# State Machine — Prototype, Iterator, Strangler

Учебный full-stack проект: конечный автомат состояний с хранением в SQLite, REST API на Node.js и веб-интерфейсом.

## Стек

- Node.js 22.5+ (встроенный модуль `node:sqlite`, внешних зависимостей нет)
- REST API на `node:http`
- Frontend — нативный HTML/CSS/JavaScript (ES-модули)

## Запуск

```bash
npm start
```

Приложение: http://localhost:3000. База `data/app.db` создаётся и заполняется при первом запуске из `db/schema.sql` и `db/seed.sql`.

Порт задаётся переменной `PORT`, путь к БД — `DB_PATH`.

## API

| Метод | URL | Назначение |
|---|---|---|
| GET | `/api/states` | Все состояния, реализация выбирается Strangler-слоем |
| GET | `/api/states/{id}` | Конкретное состояние |
| POST | `/api/states/transition` | Выполнить допустимый переход |
| GET | `/api/v1/states` | Старый контракт (legacy) |
| GET | `/api/v2/states` | Новый контракт (modern) |

Запрос перехода:

```json
{ "currentState": 1, "transition": 1 }
```

Ответ:

```json
{ "previousState": 1, "currentState": 2, "message": "Пользователь успешно авторизован" }
```

Недопустимый переход — HTTP 409:

```json
{ "error": "INVALID_TRANSITION", "message": "Переход между указанными состояниями запрещён" }
```

Реализацию, которая обработала запрос, можно увидеть в заголовке `X-Strangler-Impl` и в журнале интерфейса. Принудительный выбор — `?impl=legacy` или `?impl=v2`; доля трафика новой реализации — переменная `STRANGLER_PROGRESS` (0–100).

### Разница контрактов

- `v1`: переходы содержат `id` и `message`, нет `initialState`;
- `v2`: переходы дополнительно содержат `to` (id целевого состояния) и `target` (его имя), есть `initialState`.

## Паттерны

| Паттерн | Файл | Где используется |
|---|---|---|
| Prototype | `src/patterns/prototype.js` | `StatePrototype.clone()` и `PrototypeRegistry`: каждое чтение схемы отдаёт независимые копии состояний |
| Iterator | `src/patterns/iterator.js` | `StateIterator` с `hasNext()`/`next()`, обход коллекции в `StateMachine.all()` и поиске состояния |
| Strangler | `src/api/strangler.js` | выбор между `src/api/legacy.js` и `src/api/modern.js` по версии URL, параметру `impl` и доле трафика |
| State Machine | `src/core/state-machine.js` | проверка наличия перехода в текущем состоянии и возврат целевого состояния |

## Структура

```text
.
├── server.js
├── db/
│   ├── schema.sql
│   ├── seed.sql
│   └── database.js
├── src/
│   ├── api/        # legacy, modern, strangler, router
│   ├── core/       # repository, state-machine
│   └── patterns/   # prototype, iterator
└── public/
    ├── index.html
    ├── styles.css
    └── js/
```

## Демонстрация переходов

```text
LOGIN ──AUTH_SUCCESS──▶ AUTHENTICATED
  ▲  ◀──AUTH_ERROR──┘
  │
  ├──◀── LOGIN ── LOGOUT
  └──◀── LOGIN ── EXPIRED
```
