# TG Notes: контекст проекта

## Назначение и границы

TG Notes — совместные заметки с входом через Telegram. Один Next.js-клиент работает в Mini App и обычном браузере. Бот помогает войти, отправляет уведомления и позволяет завершать задачи из сообщения.

Девять видов заметок: `text`, `todo`, `shopping`, `events`, `collection`, `journal`, `finance`, `metrics`, `habits`. Тип задаётся при создании; отдельного API его изменения нет. Совместная работа основана на сохранении через HTTP и членстве в заметке. Синхронное редактирование через CRDT/WebSocket в текущей архитектуре не реализовано.

## Устройство репозитория

- `apps/web`: Next.js 15, React 19, App Router; интерфейс и серверные `/api/*` Route Handlers. Сервер напрямую использует PostgreSQL и Redis.
- `apps/bot`: grammY, обработчики `/start` и callback-кнопок, BullMQ worker, минутный планировщик.
- `packages/db`: Drizzle-схема, соединение с PostgreSQL и SQL-миграции.
- `packages/shared`: публичные DTO, роли, события очереди, реестр шаблонов, работа с TipTap-документом, позициями, расписаниями и процентами.
- `.agents/skills/`: проектные навыки web, db, api, telegram-auth и reminders. `.cursor/skills/tg-notes-web` ссылается на канонический frontend-навык.

Поток данных: браузер/Mini App → Next.js API → PostgreSQL; события API/планировщика → Redis/BullMQ `notifications` → бот → Telegram. Подтверждение входа через бота идёт через временный Redis ticket; сессия браузера хранится в подписанной cookie.

FSD frontend: `app` содержит маршруты Next.js, `_app` — провайдеры и конфигурацию, `_pages` — композиции экранов, `widgets` — блоки экранов, `features` — действия пользователя, `entities` — модели и запросы сущностей, `shared` — общие примитивы. Правила развития frontend находятся в существующем навыке; это не утверждение об отсутствии отклонений во всех файлах.

## Хранение

Источник схемы: `packages/db/src/schema.ts`.

- `users`: уникальный Telegram ID, профиль, часовой пояс.
- `notes`: владелец, неизменяемый через API вид, настройки JSONB, сериализованное содержимое, даты.
- `note_members`: уникальная пара заметка/пользователь и роль `owner`, `editor`, `viewer`.
- `note_invites`: токен, роль, получатель или общая ссылка, статус, срок действия.
- `note_task_reminders`: ручные напоминания о задачах внутри TipTap-документа.
- `note_items`: элементы и их дерево, строковая позиция, описание, статус, срок, исполнитель, JSONB-данные шаблона.
- `note_categories`: категории, вид доход/расход, оформление, позиция, архивирование.
- `note_accounts`: счета, начальные балансы, параметры процентов, оформление, архивирование.
- `note_records`: число `numeric(14,4)`, время, автор, ссылки на элемент/категорию/счёт.
- `note_reminders`: правило, часовой пояс, `next_run_at`, `last_run_at`, активность и счётчик ошибок.
- `note_reminder_items`, `note_reminder_targets`: выбранные элементы и получатели расписания.

Удаление заметки каскадно удаляет её зависимые данные. Удаление категории или счёта обнуляет соответствующую ссылку в записях. Удаление элемента удаляет его дочерние элементы и связанные числовые записи. Redis не является источником расписаний.

## Основные API и экраны

Экраны: `/`, `/login`, `/notes/[id]`, `/notes/[id]/add`, `/notes/[id]/records/[recordId]`, `/invite/[token]`.

- `/api/auth/telegram/{webapp,widget,login-link,login-status}` — варианты входа; `/api/auth/me` — текущий пользователь и выход.
- `/api/notes` — список и создание; `/api/notes/[id]` — чтение, изменение, удаление.
- `/api/notes/[id]/items`, `/items/[itemId]`, `/items/reorder` — элементы.
- `/api/notes/[id]/records`, `/records/[recordId]`, `/records/summary` — числовые записи и агрегаты.
- `/api/notes/[id]/categories`, `/categories/[categoryId]` — категории.
- `/api/notes/[id]/accounts`, `/accounts/[accountId]` — счета.
- `/api/notes/[id]/reminders`, `/reminders/[reminderId]` — расписания.
- `/api/notes/[id]/tasks/[taskId]/remind` — ручное напоминание о задаче TipTap.
- `/api/notes/[id]/people`, `/invites`, `/invites/[inviteId]` — кандидаты и управление приглашениями.
- `/api/invites`, `/api/invites/[token]`, `/api/invites/[token]/decline` — входящие приглашения и ответ.

Это карта маршрутов; точные методы, схемы входных данных и ответы задаются соответствующими `route.ts` и DTO в `packages/shared`.

## Локальный запуск

Требуются Node.js >=20, npm, Docker Compose и Telegram-бот. Из корня:

```sh
cp .env.example .env
docker compose up -d
npm install
npm run db:migrate
npm run dev
```

В отдельном терминале: `npm run dev:bot`. Compose поднимает только PostgreSQL 16 на 5432 и Redis 7 на 6379 с постоянными томами; web и бот запускаются отдельно. Next.js по умолчанию доступен на 3000.

Переменные перечислены в `.env.example`: `DATABASE_URL`, `REDIS_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `SESSION_SECRET`, `APP_URL`, `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`, `NEXT_PUBLIC_APP_URL`. Токен бота и секрет сессии относятся к серверу. Секрет сессии должен содержать минимум 16 символов. Реальные значения `.env` не входят в документацию.

Для Telegram Login Widget настроить домен в BotFather; для Mini App — Menu Button / Web App URL. Публичный HTTPS-адрес нужен для доступа Telegram к локальному приложению. Серверные и публичные URL/имя бота должны соответствовать одной установке.

## Изменение схемы и проверки

После редактирования схемы: `npm run db:generate`, просмотреть SQL и снапшоты в `packages/db/drizzle`, затем `npm run db:migrate`. `npm run db:push` предназначен для экспериментов: он не заменяет историю миграций общей базы. Baseline `0000_baseline` рассчитан также на ранее созданную через push базу.

`npm run build` собирает db → shared → web → bot; `npm run lint` проверяет web. `scripts/check-auth.ts` содержит старый импорт `apps/web/src/lib/telegram-auth.ts`; текущий модуль расположен в `src/shared/lib`. Этот скрипт нельзя считать рабочей проверкой без исправления.

Для запуска регрессионных тестов Jest из корня репозитория выполните `npm ci`, затем `npm test`. Набор проверяет разбор текста, сериализацию документов TipTap, назначение ID, извлечение и отметку встроенных задач в `packages/shared/src/note-content.ts` на примерах данных в памяти. Сборка приложения, PostgreSQL, Redis и Telegram для этого запуска не требуются. Проверки редактора, HTTP API, прав доступа, хранения данных и доставки уведомлений выполняются отдельно. GitHub Actions запускает те же команды на Node.js 20.x при открытии, повторном открытии и обновлении PR в `main`, а также при push в `main`.

Для этой документации применяется `openspec validate --all --strict --no-interactive`. Проверка формата спецификаций не заменяет build, lint и интеграционные проверки авторизации, БД и Telegram.

## Ограничения, важные при изменениях

- Сохранение данных и постановка уведомления не объединены в транзакционный outbox; `enqueueNotification` логирует ошибку и не откатывает сохранение.
- Worker перехватывает ошибки отправки отдельным адресатам. Параметр attempts у web-производителя не гарантирует повторную отправку такому адресату; у очередей планировщика и бота настройки производителя отличаются.
- Claim планировщика и помещение задания в Redis — разные операции. Восстановление расписания не обеспечивает exactly-once доставку и может пропустить уже прошедший одноразовый запуск после сбоя.
- Проценты начисляются при чтении счетов/записей/сводок; это побочный эффект GET. Блокировка счетов защищает параллельные начисления; ошибки начисления логируются.
- Не все Route Handlers одинаково преобразуют ошибки Zod в HTTP-ответы. Общий контракт «любая ошибка входных данных возвращает 400» здесь не заявлен.
- Эта фиксация поведения не является аудитом безопасности и не утверждает, что все межсущностные ссылки проверяются на принадлежность заметке.

## Источники

Основные точки проверки: `packages/shared/src/{index,note-kind,note-content,note-record,account-interest,reminder}.ts`, `packages/db/src/schema.ts`, `apps/web/src/app/api`, `apps/web/src/shared/lib`, `apps/web/src/_app`, `apps/bot/src/{index,scheduler,complete,login-tickets}.ts`, корневые `package.json`, `.env.example`, `docker-compose.yml`.
