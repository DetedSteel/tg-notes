import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync, spawnSync } from 'node:child_process'

const cli = fileURLToPath(new URL('./harness.mjs', import.meta.url))
function project(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'harness-test-'))
  t.after(() => rmSync(cwd, { recursive: true, force: true }))
  const dir = join(cwd, 'openspec/changes/demo')
  const write = (file, data) => writeFileSync(join(dir, file), data)
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  const commit = () => {
    git('add', '.')
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'fixture')
    return git('rev-parse', 'HEAD')
  }
  mkdirSync(dir, { recursive: true })
  git('init', '-q', '-b', 'codex/demo')
  write('../../harness-profile.json', JSON.stringify({
    branchPrefix: 'codex/', remote: 'origin', prBaseUrl: 'https://example.invalid/pr/'
  }))
  write('../../../.gitignore', 'delivery.json\n.harness-state.json\n')
  write('.openspec.yaml', 'schema: harness-coder\nskip_specs: true\n')
  write('requirements.md', 'REQ-001')
  write('proposal.md', 'Proposal')
  write('design.md', 'Design')
  write('tasks.md', '- [ ] 1.1 TASK-001')
  write('test-plan.md', '| TEST-001 | REQ-001 | TASK-001 | input | 1 | required |')
  function run(...args) {
    const result = spawnSync(process.execPath, [cli, 'demo', ...args], { cwd, encoding: 'utf8' })
    if (result.status !== 0) throw new Error(result.stderr || String(result.error))
    return JSON.parse(result.stdout)
  }
  return { write, git, commit, run, approve: n => run('approve', String(n), '--human') }
}

test('Согласования последовательны, пауза и отмена переживают перезапуск', t => {
  const { run, approve } = project(t)
  assert.equal(run().stage, 1)
  assert.throws(() => approve(2), /G1/)
  assert.throws(() => run('approve', '1'), /G1/)
  run('pause')
  assert.equal(run().mode, 'paused')
  assert.throws(() => approve(1), /остановлен/)
  run('resume')
  approve(1)
  run('cancel')
  assert.throws(() => run('resume'), /остановлен/)
})

test('Устаревшие дельты сбрасывают зависимые решения через back', t => {
  const { write, run, approve } = project(t)
  approve(1)
  write('.openspec.yaml', 'schema: harness-coder')
  assert.throws(() => approve(2), /дельты/)
  write('.openspec.yaml', 'schema: harness-coder\nskip_specs: true')
  approve(2)
  approve(3)
  write('proposal.md', 'New proposal')
  assert.throws(() => run(), /G2/)
  run('back', '2')
  assert.equal(run().approvals.length, 1)
  approve(2)
  assert.equal(run().stage, 3)
  write('gates/2.json', 'broken')
  assert.equal(run('back', '2').stage, 2)
  write('requirements.md', 'changed')
  assert.throws(() => approve(3), /G1/)
})

test('G5 требует завершённый план, два PASS и неизменённый проверенный код. Публикация привязана к HEAD', t => {
  const { write, run, approve, git, commit } = project(t)
  write('tasks.md', '- [ ] 1.1 TASK-001\n  -  [ ] 1.2 TASK-002')
  for (const n of [1, 2, 3, 4]) approve(n)
  write('tasks.md', '- [x] 1.1 TASK-001\n  -  [ ] 1.2 TASK-002')
  assert.throws(() => approve(5), /незавершённые/)
  write('tasks.md', '- [x] 1.1 другая задача')
  assert.throws(() => approve(5), /G4/)
  write('tasks.md', '- [x] 1.1 TASK-001\n  -  [X] 1.2 TASK-002')
  write('../../../app.js', 'initial')
  const sha = commit()
  const report = 'Revision: ' + sha + '\nVerdict: PASS'
  write('review.md', report)
  write('verification.md', report)
  assert.throws(() => approve(5), /Findings/)
  write('review.md', report + '\n## Findings\nНет\n## Coverage\nПроверен app.js')
  assert.throws(() => approve(5), /QA/)
  const qa = report + '\n| REQ-001 | TASK-001 | TEST-001 | 1 | 1 | PASS | npm test |'
  write('verification.md', qa.replace('TEST-001', 'TEST-002'))
  assert.throws(() => run('check'), /TEST-001/)
  write('verification.md', report.replace('PASS', 'BLOCKED'))
  assert.throws(() => approve(5), /PASS/)
  write('verification.md', qa.replace(sha, 'a'.repeat(40)))
  assert.throws(() => approve(5), /разным/)
  write('verification.md', qa)
  commit()
  assert.equal(run('check').stage, 5)
  approve(5)
  const head = commit()
  const url = 'https://example.invalid/pr/42'
  assert.throws(() => run('finish', url, 'pending'), /CI/)
  git('update-ref', 'refs/remotes/origin/codex/demo', sha)
  assert.throws(() => run('finish', url, 'passed'), /HEAD/)
  git('update-ref', 'refs/remotes/origin/codex/demo', head)
  assert.equal(run('finish', url, 'passed').delivery.revision, head)
  write('../../../app.js', 'changed')
  assert.throws(() => run(), /код/)
  run('back', '5')
  assert.equal(run().delivery, null)
})

test('Ссылки основной карты знаний существуют', () => {
  const profile = JSON.parse(readFileSync(new URL('../../../../openspec/harness-profile.json', import.meta.url)))
  const spec = new URL('../../../../' + profile.knowledge, import.meta.url)
  for (const [, target] of readFileSync(spec, 'utf8').matchAll(/\]\(([^)]+)\)/g)) {
    if (!target.includes('://')) assert.ok(existsSync(new URL(target, spec)), target)
  }
})
