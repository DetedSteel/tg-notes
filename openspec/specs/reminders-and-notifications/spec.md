# Reminders and Notifications

## Purpose

Описать расписания в PostgreSQL, отправку событий через очередь notifications и действия с задачами из Telegram, сохраняя реальные границы надёжности доставки.

## Requirements

### Requirement: Правила расписания
Система SHALL поддерживать once, before, daily, weekly и monthly, хранить часовой пояс и nextRunAt в PostgreSQL и отклонять создание правила без будущего запуска с 400.

#### Scenario: Напоминание перед событием
- **WHEN** editor создаёт before-напоминание для элемента со сроком и будущим временем отправки
- **THEN** nextRunAt рассчитывается относительно срока с учётом leadMinutes

#### Scenario: Читатель создаёт расписание
- **WHEN** viewer создаёт напоминание
- **THEN** API возвращает 403

#### Scenario: Нет сессии
- **WHEN** пользователь без сессии запрашивает расписания
- **THEN** API возвращает 401

### Requirement: Элементы и получатели
Система SHALL поддерживать несколько связанных элементов через note_reminder_items и получателей через note_reminder_targets, выбирать получателей из участников заметки и использовать создателя при отсутствии подходящих получателей.

#### Scenario: Получатели по умолчанию
- **WHEN** editor создаёт расписание без targetUserIds
- **THEN** получателем становится этот editor

### Requirement: Планировщик
Планировщик SHALL запускать обработку при старте и каждые 60 секунд, забирать до 200 просроченных активных записей через FOR UPDATE SKIP LOCKED, обнулять nextRunAt при claim и после обработки вычислять следующий запуск.

#### Scenario: Повторяемое расписание
- **WHEN** планировщик обработал daily-напоминание
- **THEN** событие ставится в очередь при наличии получателей и подходящих элементов, а nextRunAt переносится на следующее подходящее время

#### Scenario: Выполненные checkbox-задачи
- **WHEN** все выбранные checkbox-элементы уже выполнены
- **THEN** сообщение о них не ставится в очередь

### Requirement: Уведомления и завершение из Telegram
Система SHALL доставлять задания через BullMQ `notifications`; бот SHALL проверять пользователя и canWrite перед завершением item или TipTap task из callback-кнопки.

#### Scenario: Завершение задачи редактором
- **WHEN** editor нажимает кнопку завершения существующего открытого элемента
- **THEN** элемент получает статус done и checkedAt

#### Scenario: Повторное нажатие
- **WHEN** пользователь повторно завершает уже выполненный элемент
- **THEN** обработчик сообщает already=true без повторного изменения

#### Scenario: Читатель нажимает кнопку
- **WHEN** viewer пытается завершить задачу из Telegram
- **THEN** обработчик возвращает отказ forbidden

## Delivery limitations

Claim в PostgreSQL и enqueue в Redis не атомарны. Worker логирует ошибки отдельных отправок, не пробрасывая их как ошибку задания. Поэтому эта спецификация не обещает exactly-once, обязательные повторные попытки каждому получателю или гарантированное восстановление пропущенного одноразового уведомления.

## Implementation references

- `packages/shared/src/{reminder,index}.ts`
- `apps/web/src/shared/lib/{queue,reminder-items,note-notifications}.ts`
- `apps/web/src/app/api/notes/[id]/reminders/`
- `apps/bot/src/{scheduler,index,complete,callback}.ts`
