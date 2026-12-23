# Web Experience

## Purpose

Зафиксировать реализованные общие механизмы web-клиента: русский и английский языки, выбор темы, интеграцию с Telegram и единый доступ к серверному API.

## Requirements

### Requirement: Локализация
Клиент SHALL поддерживать ru и en через next-intl. Сервер выбирает допустимую locale cookie, затем Accept-Language, затем ru; Mini App при отсутствии допустимого пользовательского выбора сохраняет язык Telegram в locale cookie.

#### Scenario: Выбор пользователя
- **WHEN** locale cookie содержит en
- **THEN** сервер загружает английский каталог сообщений

#### Scenario: Нет поддерживаемого языка
- **WHEN** допустимой cookie нет и Accept-Language не соответствует поддерживаемым языкам
- **THEN** используется ru

### Requirement: Явный выбор языка
Клиент SHALL предоставлять переключатель русского и английского языка. Выбор SHALL сохраняться в locale cookie и обновлять интерфейс; ручной выбор SHALL иметь приоритет над языком Telegram и Accept-Language.

#### Scenario: Переключение на английский
- **WHEN** пользователь выбирает English
- **THEN** интерфейс обновляется на английском, выбор сохраняется после перезагрузки, а содержимое пользовательских заметок не переводится автоматически

#### Scenario: Оба хранилища cookie доступны во встроенном приложении
- **WHEN** пользователь меняет язык или обнаружен новый часовой пояс в iframe, где доступны обычные и partitioned cookie
- **THEN** клиент сохраняет одинаковое значение в обоих доступных хранилищах и обновляет серверный контекст после подтверждения записи
- **AND** при получении доступа к обычным cookie клиент сохраняет ранее видимые допустимые значения языка и часового пояса, чтобы старые cookie не отменили выбор пользователя

### Requirement: Темы
Клиент SHALL поддерживать system/light/dark через next-themes с синхронизацией class и data-theme. В Mini App параметры Telegram используются при отсутствии явного выбора light/dark.

#### Scenario: Явный выбор темы
- **WHEN** пользователь выбрал dark в Mini App
- **THEN** приложение применяет dark и синхронизирует оформление Telegram с выбором

### Requirement: Клиентские запросы
Клиент SHALL использовать общий axios instance с baseURL=/api, cookie credentials и заголовком X-Timezone при доступности часового пояса браузера. Серверное состояние сущностей управляется TanStack Query.

#### Scenario: Истечение сессии
- **WHEN** обычный запрос получает 401 вне страницы login и не относится к исключённым auth-маршрутам
- **THEN** interceptor направляет пользователя на /login с текущим путём в next

### Requirement: Часовой пояс интерфейса
Клиент SHALL обнаруживать часовой пояс браузера и сохранять его в cookie для форматирования дат через next-intl.

#### Scenario: Изменение зоны
- **WHEN** при фокусе окна обнаружен часовой пояс, отличающийся от переданного сервером
- **THEN** клиент обновляет cookie и обновляет серверный контекст страницы

## Implementation references

- `apps/web/src/_app/{providers/ui/providers.tsx,i18n/request.ts}`
- `apps/web/src/shared/{api/http.ts,config/i18n.ts,lib/telegram.ts}`
- `apps/web/src/features/auth-telegram/ui/auth-provider.tsx`
- `apps/web/src/shared/i18n/messages/{ru,en}.json`
- `apps/web/src/features/switch-locale/ui/locale-switcher.tsx`
