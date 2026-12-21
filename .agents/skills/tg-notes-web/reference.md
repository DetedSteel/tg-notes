# TG Notes Web: точки входа

Открывай только раздел, относящийся к задаче. Пути приведены от корня репозитория.

## Структура

- Маршруты: `apps/web/src/app`; провайдеры: `src/_app/providers/ui/providers.tsx`.
- Экраны: `src/_pages/{home,login,note-editor,invite-accept,add-finance-record}`.
- Каркас: `src/widgets/app-shell`; выбор board: `src/_pages/note-editor/ui/note-board.tsx`.
- Сущности и запросы: `src/entities/*/api`; публичные экспорты: `index.ts` каждого slice.
- Пример query keys: `src/entities/note/api/note-keys.ts`; запросов и мутаций: `use-notes.ts`.
- Серверные маршруты используют `src/shared/lib`; клиентские импорты БД и секретов запрещены.

## Оформление и Telegram

- Глобальные импорты/шрифт: `src/app/globals.css`.
- Семантические цвета: `src/_app/styles/telegram-theme.css`.
- Telegram API и перевод themeParams в CSS: `src/shared/lib/telegram.ts`.
- ThemeChanged и провайдеры: `src/_app/providers/ui/providers.tsx`.
- Переключатель темы: `src/features/switch-theme/ui/theme-switcher.tsx`.
- SafeArea и SegmentedControl: `src/shared/ui/{safe-area,segmented-control}.tsx`.
- Тема графиков: `src/shared/ui/chart.tsx`.
- Отчёт о текущем состоянии: `openspec/design-review.md`.
- Принятые требования: `openspec/specs/telegram-design/spec.md`.

Не копируй палитру в эту справку: источник значений — CSS, источник продуктовых требований — OpenSpec. Старая справка расходилась с CSS по фону light и приводила устаревший скетч провайдеров.

## Локализация и сеть

- Локали/зоны/cookie: `src/shared/config/i18n.ts`.
- Серверный выбор: `src/_app/i18n/request.ts`.
- Каталоги: `src/shared/i18n/messages/{ru,en}.json`.
- Общий HTTP client, X-Timezone и 401: `src/shared/api/http.ts`.
- Вход и предварительная настройка языка Mini App: `src/features/auth-telegram/ui/auth-provider.tsx`.

## Проверка зависимостей

Версии и доступные команды проверяй в `apps/web/package.json` и lockfile. Для новых API библиотек обращайся к официальной документации соответствующей версии; этот навык не заменяет документацию HeroUI/Next.js.
