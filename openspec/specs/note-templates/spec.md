# Note Templates

## Purpose

Описать девять существующих шаблонов заметок, их движки хранения и общую модель элементов, используемую списками, дневником и трекерами.

## Requirements

### Requirement: Реестр шаблонов
Система SHALL определять возможности шаблонов через NOTE_TEMPLATES: text использует content; todo/shopping/events/collection/journal — items; finance — records; metrics/habits — items и records.

#### Scenario: Выбор экрана
- **WHEN** открывается заметка известного kind
- **THEN** клиент выбирает соответствующий note board и возможности этого шаблона

### Requirement: Особенности элементов
Система SHALL поддерживать задачи todo с описанием, сроком и исполнителем; shopping с количеством и единицей; events с датой; collection со статусами, оценкой и ссылкой; journal с датированным описанием и настроением.

#### Scenario: Статусы коллекции
- **WHEN** у collection нет собственных settings.statuses
- **THEN** используются статусы planned, active и done из реестра

### Requirement: CRUD и порядок элементов
Система SHALL предоставлять чтение элементов участникам с правом read и изменения с правом write, хранить порядок строковым position и использовать positionBetween при перестановке.

#### Scenario: Перемещение в начало
- **WHEN** editor перемещает элемент с afterId=null
- **THEN** элемент получает позицию перед остальными в выбранном списке соседей

#### Scenario: Читатель изменяет элемент
- **WHEN** viewer создаёт элемент
- **THEN** сервер возвращает 403

#### Scenario: Нет сессии
- **WHEN** запрос элементов не содержит действительной сессии
- **THEN** сервер возвращает 401

### Requirement: Трекеры привычек и метрик
Система SHALL использовать элементы как определения привычек/метрик и note_records как историю отметок/замеров. Серия привычки считается по локальным календарным дням клиента.

#### Scenario: Сегодня ещё нет отметки
- **WHEN** привычка отмечена вчера, но не сегодня
- **THEN** текущая серия считается от вчера и не обнуляется до конца текущего дня

## Implementation references

- `packages/shared/src/{note-kind,note-item,position}.ts`
- `apps/web/src/app/api/notes/[id]/items/`
- `apps/web/src/widgets/note-*-board/`
- `apps/web/src/shared/lib/habits.ts`
