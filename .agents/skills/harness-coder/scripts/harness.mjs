import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [id, action = 'status', arg, flag] = process.argv.slice(2)
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const check = (ok, message) => { if (!ok) throw new Error(message) }
const dir = 'openspec/changes/' + id
const gate = n => 'gates/' + n + '.json'
const stateFile = '.harness-state.json'
const delivery = 'delivery.json'

function path(file) {
  let p = '.'
  for (const segment of (dir + '/' + file).split('/')) {
    p = join(p, segment)
    if (existsSync(p)) check(!lstatSync(p).isSymbolicLink(), 'Недопустимая ссылка ' + p)
  }
  return p
}
function read(file) {
  const text = readFileSync(path(file), 'utf8').replace(/\r\n/g, '\n').trim()
  check(text, 'Пустой файл ' + file)
  return text
}
const load = file => existsSync(path(file)) ? JSON.parse(read(file)) : null
function save(file, value) {
  const tmp = path(file + '.tmp')
  writeFileSync(tmp, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' })
  renameSync(tmp, path(file))
}

function specs(folder = 'specs') {
  if (!existsSync(path(folder))) return []
  return readdirSync(path(folder), { withFileTypes: true }).flatMap(entry => {
    const file = folder + '/' + entry.name
    check(!entry.isSymbolicLink(), 'Недопустимая ссылка ' + file)
    return entry.isDirectory() ? specs(file) : [file]
  }).sort()
}

// Keep task markers consistent with OpenSpec, including nested and numbered tasks.
function plan() {
  let total = 0
  let remaining = 0
  const task = /^(\s*(?:[-*+]|\d{1,9}[.)])\s*)\[(?:\s*([^\]\s]?)\s*\](?![([])|\s+\])/
  const content = read('tasks.md').split('\n').map(line => line.replace(task, (_, prefix, marker) => {
    total++
    if (marker?.toLowerCase() !== 'x') remaining++
    return prefix + '[ ]'
  })).join('\n')
  check(total, 'Нет задач')
  return { content, remaining }
}

function tableRows(text) {
  return text.split('\n').map(line => line.trim().split('|').slice(1, -1).map(cell => cell.trim()))
}

function verifyResults(body) {
  const rows = tableRows(body).filter(row => /TEST-\d+/.test(row[2]))
  const passed = rows.filter(row => row.length >= 7 && row.every(Boolean) &&
    /REQ-\d+/.test(row[0]) && row[5] === 'PASS')
  check(passed.length, 'Нет результатов QA с доказательствами')
  for (const row of tableRows(read('test-plan.md'))) {
    const test = row[0]?.match(/TEST-\d+/)?.[0]
    if (!test || row[5] === 'optional') continue
    const results = rows.filter(r => r[2].match(/TEST-\d+/)?.[0] === test)
    check(results.length && results.every(r => passed.includes(r)), 'Не подтверждена проверка ' + test)
  }
}

function inputs(n) {
  switch (n) {
    case 1: return [read('requirements.md')]
    case 2: {
      const files = specs()
      const skip = /^skip_specs:\s*true\s*$/m.test(read('.openspec.yaml'))
      check(skip ? files.length === 0 : files.some(f => f.endsWith('/spec.md')), 'Проверь дельты и skip_specs')
      return [read('proposal.md'), skip, files.map(f => [f, read(f)])]
    }
    case 3: return [read('design.md')]
    case 4: {
      // Progress is mutable. The agreed wording, order and scope stay fixed.
      return [plan().content, read('test-plan.md')]
    }
    case 5: {
      check(!plan().remaining, 'Есть незавершённые задачи')
      const reports = [read('review.md'), read('verification.md')]
      const revisions = reports.map((text, index) => {
        const revision = text.match(/^Revision: ([a-f0-9]{40}|[a-f0-9]{64})$/m)?.[1]
        check(revision && text.match(/^Revision:/gm)?.length === 1 &&
          /^Verdict: PASS$/m.test(text) && text.match(/^Verdict:/gm)?.length === 1,
          'Нужны SHA и два независимых PASS')
        const body = text.replace(/<!--[\s\S]*?-->/g, '')
        if (index === 0) {
          for (const section of ['Findings', 'Coverage']) {
            check(body.split('## ' + section + '\n')[1]?.split('\n## ')[0].trim(), 'Заполни раздел ' + section)
          }
        } else {
          verifyResults(body)
        }
        return revision
      })
      const [sha] = revisions
      check(sha === revisions[1], 'Отчёты относятся к разным ревизиям')
      git('merge-base', '--is-ancestor', sha, 'HEAD')
      const except = ['review.md', 'verification.md', gate(5)].map(f => ':(exclude)' + dir + '/' + f)
      check(!git('diff', '--name-only', sha, '--', '.', ...except), 'Изменился проверенный код')
      check(!git('ls-files', '--others', '--exclude-standard', '--', '.', ...except), 'Есть непроверенные файлы')
      return reports
    }
    default: throw new Error('Неизвестный этап')
  }
}
function digest(n) {
  return createHash('sha256').update(JSON.stringify([id, n, inputs(n)])).digest('hex')
}

function run() {
  check(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id ?? '') && id !== 'archive', 'Нужен change-id в kebab-case')
  const profile = JSON.parse(readFileSync('openspec/harness-profile.json', 'utf8'))
  check(git('branch', '--show-current') === profile.branchPrefix + id, 'Проверь ветку изменения')
  check(/^schema:\s*harness-coder\s*$/m.test(read('.openspec.yaml')), 'Другая схема изменения')
  const state = load(stateFile) ?? { mode: 'active', history: [] }
  const time = new Date().toISOString()
  if (state.mode !== 'active') {
    if (action === 'status') return state
    check(state.mode === 'paused' && ['resume', 'cancel'].includes(action), 'Процесс остановлен')
  }
  if (['pause', 'resume', 'cancel'].includes(action)) {
    check(action !== 'resume' || state.mode === 'paused', 'Нет паузы')
    state.mode = { pause: 'paused', resume: 'active', cancel: 'cancelled' }[action]
    state.history.push({ action, time })
    save(stateFile, state)
    return state
  }
  let stage = 1
  const receipts = []
  while (stage <= 5 && existsSync(path(gate(stage)))) {
    if (action === 'back' && stage >= Number(arg)) break
    const receipt = load(gate(stage))
    check(receipt?.stage === stage && receipt.digest === digest(stage), 'Устарело G' + stage + '. Выполни back ' + stage)
    receipts.push(receipt)
    stage++
  }
  if (action === 'back') {
    check(/^[1-5]$/.test(arg) && Number(arg) <= stage, 'Неверный этап возврата')
    const files = [5, 4, 3, 2, 1].filter(n => n >= Number(arg)).map(gate)
    const revoked = [delivery, ...files].filter(f => existsSync(path(f)))
      .map(file => ({ file, original: readFileSync(path(file), 'utf8') }))
    state.history.push({ action, time, stage: Number(arg), revoked })
    save(stateFile, state)
    for (const file of [delivery, ...files]) {
      if (existsSync(path(file))) unlinkSync(path(file))
    }
    return { stage: Number(arg), revalidateDownstream: true }
  }
  for (let n = stage + 1; n <= 5; n++) check(!existsSync(path(gate(n))), 'Пропущено согласование. Выполни back ' + stage)
  if (action === 'check') {
    check(stage <= 5, 'Все пять решений уже получены')
    return { stage, digest: digest(stage) }
  }
  if (action === 'approve') {
    check(stage <= 5 && String(stage) === arg && flag === '--human', 'Нужно явное решение человека для G' + stage)
    const receipt = { stage, time, digest: digest(stage) }
    if (stage === 5) check(!git('status', '--porcelain'), 'Сначала закоммить отчёты и проверь чистоту ветки')
    mkdirSync(path('gates'), { recursive: true })
    save(gate(stage), receipt)
    return { approved: stage, stage: stage + 1 }
  }
  if (action === 'finish') {
    check(stage === 6 && !git('status', '--porcelain'), 'Нужны G5 и чистая ветка')
    check(arg?.startsWith(profile.prBaseUrl) && /^[1-9]\d*$/.test(arg.slice(profile.prBaseUrl.length)), 'Нужна ссылка на PR проекта')
    check(['passed', 'not-configured'].includes(flag), 'Проверь обязательные проверки CI')
    const revision = git('rev-parse', 'HEAD')
    check(git('rev-parse', 'refs/remotes/' + profile.remote + '/' + profile.branchPrefix + id) === revision,
      'Удалённая ветка не соответствует HEAD')
    save(delivery, { url: arg, revision, ci: flag, time })
  } else check(action === 'status', 'Неизвестное действие')
  const result = load(delivery)
  if (result) check(stage === 6 && result.revision === git('rev-parse', 'HEAD'), 'Проверь публикацию заново')
  return { stage, mode: state.mode, approvals: receipts, delivery: result }
}

try {
  console.log(JSON.stringify(run(), null, 2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
