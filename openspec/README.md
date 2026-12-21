# OpenSpec в TG Notes

Это исходная документация существующего проекта, составленная по коду 10 ноября 2026 года. Она фиксирует реализованные возможности, а не подтверждает их проверку на работающей инфраструктуре.

- [Контекст, архитектура, запуск и ограничения](project.md).
- [Вход и сессии](specs/telegram-auth/spec.md).
- [Заметки и роли](specs/notes/spec.md).
- [Совместный доступ и приглашения](specs/collaboration/spec.md).
- [Шаблоны и элементы](specs/note-templates/spec.md).
- [Числовые записи, финансы и проценты](specs/records-and-finance/spec.md).
- [Напоминания и Telegram-уведомления](specs/reminders-and-notifications/spec.md).
- [Язык, темы и клиентские запросы](specs/web-experience/spec.md).
- [Проверка сходства с Telegram и текущие пробелы дизайна](design-review.md).
- [Требования дизайна](specs/telegram-design/spec.md) — принятая спецификация оформления.

## Как работать с изменениями

`specs/<capability>/spec.md` — действующее описание возможностей. `changes/<name>/` — предложение изменения с артефактами `proposal.md`, `design.md`, `specs/` и `tasks.md`. Архивировано [align-telegram-design](changes/archive/2026-11-16-align-telegram-design/proposal.md): требования, техническое решение и задачи; реализация принята пользователем, 18/18 задач закрыты.

1. Посмотреть контекст: `openspec list --json`, `openspec list --specs`, `openspec context`.
2. Создать изменение: `openspec new change <name>`.
3. Посмотреть зависимости: `openspec status --change <name> --json`.
4. Получать шаблоны и указания для каждого артефакта через `openspec instructions <artifact> --change <name> --json`, начиная с `proposal`.
5. После согласования предложения реализовать задачи и проверить поведение.
6. Проверить артефакты: `openspec validate <name> --strict --no-interactive`.
7. После завершения выполнить `openspec archive <name>`: delta-спецификации переходят в основную документацию.

Проверка всей документации:

```sh
openspec validate --all --strict --no-interactive
```

Документация пишется по-русски; структурные заголовки OpenSpec, SHALL/MUST и WHEN/THEN остаются по-английски. Для будущих изменений используются секции `ADDED Requirements`, `MODIFIED Requirements`, `REMOVED Requirements`; в основных спецификациях — `Requirements`.

Инициализация выполнена с `--tools none`: дополнительные навыки и команды для агентов не генерировались. Проектные навыки будут создаваться отдельно после выбора пользователя.
