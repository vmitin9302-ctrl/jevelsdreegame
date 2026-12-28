# Jevels Dree

Одиночная игра «три в ряд» о восстановлении волшебной фермы. Интерфейс на русском языке.

## Запуск

Нужны Node.js 24 LTS или новее и npm. Из корня проекта выполните

```sh
npm ci
npm run dev
```

Откройте [локальную версию](http://127.0.0.1:5173/). Команда `npm test` запускает Vitest, `npm run build` проверяет типы и собирает `dist`, `npm run preview` раздаёт сборку.

[Правила](docs/GDD.md) · [Архитектура](docs/ARCHITECTURE.md) · [Решения](docs/DECISIONS.md) · [Иллюстрации](docs/art/prompts.md)

Версии пакетов зафиксированы в package-lock.json. Код распространяется по [MIT](LICENSE). Для локального поиска вызовов через `tools/trace.cjs` нужен глобальный пакет `@google-cloud/spannercg@0.1.19`. Игра от него не зависит.
