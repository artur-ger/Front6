# Домашнее задание 6: управление состоянием и чаты

Проект реализует многочатовый интерфейс на React + TypeScript с глобальным состоянием, роутингом, localStorage и интеграцией с GigaChat API.

## Технологии

- React + TypeScript + Vite
- Context API + useReducer
- React Router
- react-markdown + remark-gfm
- rehype-highlight + highlight.js

## Запуск

1. Установить зависимости:

```bash
npm install
```

2. Создать `.env` на основе `.env.example`:

```env
VITE_GIGACHAT_API_URL=https://gigachat.devices.sberbank.ru/api/v1/chat/completions
VITE_GIGACHAT_ACCESS_TOKEN=your_access_token
VITE_GIGACHAT_MODEL=GigaChat
VITE_GIGACHAT_SYSTEM_PROMPT=Ты полезный AI-ассистент.
```

3. Запустить dev-сервер:

```bash
npm run dev
```

4. Сборка production:

```bash
npm run build
```

## Что реализовано по критериям

- Глобальный стор чатов вынесен в Context + useReducer.
- Типы сущностей (`Chat`, `Message`, `ChatState`, `ChatAction`) определены в TypeScript.
- Sidebar показывает список всех чатов.
- Реализованы создание, переключение, переименование и удаление чатов.
- Переключение между чатами сохраняет историю сообщений.
- Реализован поиск по названию чата и последнему сообщению.
- История чатов сохраняется в localStorage и восстанавливается при перезагрузке.
- Добавлена обработка битых данных localStorage через try/catch.
- Настроены маршруты `/` и `/chat/:id`.
- При прямом переходе по `/chat/:id` чат восстанавливается по id.
- При удалении активного чата выполняется корректный возврат на `/`.
- Название чата автогенерируется по первому сообщению (с fallback `Диалог N`).
- Заглушки заменены на реальные запросы к GigaChat API.
- В API передаётся полный контекст диалога (`messages` с ролями).
- Реализован streaming-режим с fallback на обычный REST.
- Ответы ассистента рендерятся как markdown.
- В markdown-коде включена подсветка синтаксиса.

## Структура ключевых модулей

- `src/app/providers/ChatProvider.tsx` — глобальное состояние и бизнес-логика чатов.
- `src/app/router/routes.tsx` — маршруты приложения.
- `src/components/sidebar/Sidebar.tsx` — список/поиск/CRUD чатов.
- `src/components/chat/ChatWindow.tsx` — окно диалога и отправка сообщений.
- `src/components/chat/MessageList.tsx` — markdown и подсветка кода.
- `src/api/gigachat.ts` — REST/SSE интеграция с GigaChat.
- `src/utils/storage.ts` — сохранение и восстановление из localStorage.
- `src/types/chat.ts` — типы данных.
