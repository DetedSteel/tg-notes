# Verification

Revision: 45ee5b5c38aa322529893799f099d0a623724942

Verdict: PASS

| REQ | TASK | TEST | Ожидание | Факт | Статус | Доказательство |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | TASK-003, TASK-006 | TEST-001 | Пустые заметки дают один абзац, старая заметка сохраняет пустую строку | Три проверки прошли, полные деревья сопоставлены через `toStrictEqual` | PASS | `tests/note-content.test.ts`, `A-test.json` |
| REQ-002 | TASK-003, TASK-006 | TEST-002 | Сериализация и повторный разбор сохраняют содержимое TipTap | Дерево с marks, ID и checked совпадает с `structuredClone` исходного документа | PASS | `tests/note-content.test.ts`, `A-test.json` |
| REQ-003 | TASK-003, TASK-006 | TEST-003 | Существующий ID сохранён, отсутствующий присвоен, вход неизменён | ID `existing` сохранён, присвоен `generated`, вход совпадает с независимой копией | PASS | `tests/note-content.test.ts`, `A-test.json` |
| REQ-004 | TASK-003, TASK-006 | TEST-004 | Извлекаются задачи с непустыми строковыми ID в исходном порядке | Получены ровно две ожидаемые задачи `z`, `a`, с правильными text и checked. Примеры с отсутствующим, пустым и числовым ID исключены | PASS | `tests/note-content.test.ts`, `A-test.json` |
| REQ-005 | TASK-003, TASK-006 | TEST-005 | Установка и снятие checked меняют только указанную задачу без мутаций входов | Обе операции прошли строгое сравнение полных деревьев, входы совпали с независимыми копиями | PASS | `tests/note-content.test.ts`, `A-test.json` |
| REQ-006 | TASK-002, TASK-006 | TEST-006 | Чистая установка, единственный файл тестов, запуск до сборки | `npm ci`, `npm test -- --listTests`, `npm test` вернули 0. Найден только `tests/note-content.test.ts`. Семь тестов прошли, пропущенных 0. Конфигурация и зависимости соответствуют дизайну. Проверены 412 исходных и 598 новых диапазонов Node, несовместимостей с указанными версиями 0 | PASS | `A-ci.log`, `A-list.log`, `A-test.log`, `A-test.json`, `engines.log`, `package.json`, `package-lock.json`, `jest.config.cjs` |
| REQ-007 | TASK-004, TASK-006 | TEST-007 | Workflow запускается для PR и push согласно дизайну, ошибки завершают job | Статически подтверждены события PR opened, reopened, synchronize с базой main, push в main, один job Ubuntu, `contents: read`, checkout, Node 20.x, последовательные шаги npm ci и npm test. Фильтры путей, подавление ошибок, сервисы, секреты и сборка отсутствуют | PASS | `.github/workflows/regression-tests.yml` |
| REQ-008 | TASK-005, TASK-006 | TEST-008 | Документы согласованно определяют команды и границы покрытия | Оба документа определяют запуск из корня `npm ci`, затем `npm test`, и покрытие содержимого заметок и встроенных задач в памяти. Доставка через Redis и Telegram не проверена | PASS | `openspec/project.md:80`, `openspec/changes/add-regression-tests-ci/specs/project-knowledge/spec.md` |
| REQ-006 | TASK-002, TASK-006 | TEST-009 | Искажённое ожидание вызывает ошибку именно соответствующего примера | В B установка 0, первоначальный запуск 0, семь успешных тестов. После изменения ожидания `Первая` на `Wrong expected text` только в B повторный запуск вернул 1. Упал `preserves empty paragraphs in legacy plain-text notes` с указанным расхождением текста, шесть остальных тестов прошли | PASS | `B-ci.log`, `B-test.log`, `B-negative.log` |
| REQ-001–008 | TASK-001, TASK-007 | TEST-010 | Чистая назначенная ревизия, согласованные границы изменений, успешные сборка и строгая валидация | До и после прогона ветка `codex/add-regression-tests-ci`, SHA совпадает, рабочее дерево чистое. Diff относительно `0d0338db8ce453d19081eb2a0c10ff1bacc32feb` соответствует границам. Сборка db, shared, web, bot вернула 0. Строгая валидация вернула 0, 10 объектов прошли, ошибок 0 | PASS | `A-build.log`, `A-validate.log`, вывод Git |

## Команды и результаты

Окружение: Microsoft Windows 11 Home, PowerShell, Node.js v24.11.0, npm 11.21.2, OpenSpec 1.17.0.

Исходники назначенного SHA получены через `git archive --format=zip --output=<путь> 45ee5b5c38aa322529893799f099d0a623724942` и распакованы в два отдельных временных каталога A и B. Локальные `.env`, `node_modules`, результаты сборки и секреты приложения не переносились.

Команды в копии A:

| Команда | Код выхода | Результат |
| --- | --- | --- |
| `npm.cmd ci` | 0 | Установлено 799 пакетов |
| `npm.cmd test '--' '--listTests'` | 0 | Единственный файл `tests/note-content.test.ts` |
| `npm.cmd test` | 0 | 7 passed, 0 failed, 0 skipped |
| `npm.cmd run build` | 0 | Собраны db, shared, web и bot |
| `openspec validate --all --strict --no-interactive` | 0 | 10 passed, 0 failed |
| `npm.cmd test '--' '--json' '--outputFile=../A-test.json'` | 0 | Подтверждены имена и успешные статусы всех семи примеров |

Команды в копии B:

| Команда | Код выхода | Результат |
| --- | --- | --- |
| `npm.cmd ci` | 0 | Установка успешна |
| `npm.cmd test` | 0 | 7 passed |
| `npm.cmd test` после изменения одного ожидания | 1 | 1 failed, 6 passed, 0 skipped |

Статическая сверка исходного и нового lock-файлов через `semver.satisfies` дала 0 несовместимых диапазонов для Node 20.19.0, 22.13.0 и 24.11.0. Корневой `engines.node` остался `>=20`. Cypress отсутствует в обоих деревьях.

Фактические условия Jest соответствуют дизайну: Node environment, ограничение корневым каталогом `tests`, шаблон `**/*.test.ts`, преобразование ts-jest с ES2022, CommonJS, Node, strict, прямые импорты из `@jest/globals` и `../packages/shared/src/note-content`. Модификаторы `.skip`, `.only`, `.todo` отсутствуют.

Доказательства сохранены вне рабочего дерева в `%TEMP%\tg-notes-qa-6e89e756e8854228aaffe4508f2f32bb\`. Имена файлов указаны в таблице.

Итог по обязательным проверкам: **10 PASS, 0 FAIL, 0 BLOCKED**.

## Limitations

- Фактический запуск выполнен на Node.js 24.11.0. Совместимость с указанными версиями Node.js 20 и 22 проверена статически.
- `npm ci` успешно завершился с предупреждениями об устаревших пакетах, install scripts и сообщением npm audit о 72 уязвимостях (30 moderate, 40 high, 2 critical). Отдельная оценка их происхождения и исправление зависимостей в план проверки не входят.
- Сборка web завершилась с четырьмя предупреждениями ESLint в `manage-accounts.tsx`, `reminder-list.tsx` и `note-todo-board.tsx`.
- Отдельные проверки редактора, HTTP API, лимита размера, прав доступа, хранения данных и `note_items`, расписаний, кнопок, доставки через Redis и Telegram не выполнялись. Эмуляция Telegram, подмена API и проверки реальной инфраструктуры приложения не выполнялись.
- Отдельные проверки профиля web, db, auth и harness неприменимы к согласованным границам QA.
- TEST-007 подтверждён статически. После G5 требуется проверить фактический запуск GitHub Actions на SHA открытого PR в main, шаги установки и тестирования, обязательные статусы и сохранить ссылку на запуск. Удалённая проверка ожидает этапа публикации.
