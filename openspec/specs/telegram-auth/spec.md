# Telegram Auth

## Purpose

Описать существующие способы входа через Telegram и общую сессию пользователя в Mini App и браузере, включая временный вход через бота.

## Requirements

### Requirement: Проверка данных Telegram
Сервер SHALL проверять HMAC-подпись Mini App initData и Telegram Login Widget и отклонять данные без обязательных полей или старше 24 часов.

#### Scenario: Корректный вход Mini App
- **WHEN** клиент передаёт корректно подписанные свежие initData с пользователем
- **THEN** сервер использует Telegram ID для создания или обновления пользователя и выдаёт сессию

#### Scenario: Неверная подпись
- **WHEN** подпись initData или Login Widget не совпадает с вычисленной
- **THEN** проверка авторизации завершается ошибкой

### Requirement: Общая подписанная сессия
Система SHALL использовать cookie `tg_notes_session` с JWT HS256 на семь дней, `httpOnly`, `sameSite=lax`, путём `/` и `secure` в production.

#### Scenario: Чтение сессии
- **WHEN** сервер получает действительный подписанный JWT с userId и telegramId
- **THEN** запрос связывается с этим пользователем

#### Scenario: Невалидная сессия
- **WHEN** cookie отсутствует, истекла или не проходит проверку
- **THEN** защищённый API рассматривает запрос как неавторизованный

### Requirement: Вход через бота
Система SHALL поддерживать Redis ticket сроком пять минут со статусами pending и confirmed и ссылкой `start=login_<token>` для подтверждения ботом.

#### Scenario: Подтверждение входа
- **WHEN** пользователь подтверждает действующий ticket через бота и браузер получает подтверждение
- **THEN** сервер потребляет ticket, создаёт общую cookie-сессию и удаляет подтверждённый ticket из Redis

#### Scenario: Истёкший ticket
- **WHEN** ticket больше не существует в Redis
- **THEN** он не может быть использован для создания сессии

## Implementation references

- `apps/web/src/shared/lib/{telegram-auth,session,login-ticket,complete-login}.ts`
- `apps/web/src/app/api/auth/`
- `apps/bot/src/login-tickets.ts`
- `packages/shared/src/index.ts`
