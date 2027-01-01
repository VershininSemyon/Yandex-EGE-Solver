# EGE Solver

## Локальный запуск

Настройки Redis и PostgreSQL — в `.env` (пример: `.env.example`).
Используются существующие сеть `yandexegesolver_default` и тома локального запуска;
при первом запуске создать сеть командой `docker network create yandexegesolver_default`.

```bash
docker build -t ege-solver-solutions:local .
docker run -d --name ege-solver-local --network yandexegesolver_default --env-file .env \
  -e POSTGRES_HOST=127.0.0.1 -e REDIS_HOST=127.0.0.1 \
  -p 127.0.0.1:10000:10000 -p 127.0.0.1:8081:8081 -p 127.0.0.1:5541:5540 \
  -v yandexegesolver_postgres-data:/var/lib/postgresql/data \
  -v yandexegesolver_redisinsight-data:/data \
  ege-solver-solutions:local
```

- Сайт: http://127.0.0.1:10000
- Swagger: http://127.0.0.1:10000/docs
- История: http://127.0.0.1:10000/api/solutions
- Adminer 4.8.1: http://127.0.0.1:8081 или http://127.0.0.1:10000/adminer/
- Redis Insight: http://127.0.0.1:5541/redisinsight/

В Adminer выбрать PostgreSQL, сервер `127.0.0.1`, пользователя, пароль и базу
из `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB_NAME` в `.env`.
Файлы Adminer берутся из образа `adminer:4.8.1`; он работает отдельно от FastAPI.

При запуске автоматически выполняется `alembic upgrade head`.
Данные PostgreSQL сохраняются в томе `/var/lib/postgresql/data`.
Для внешнего reverse proxy указать его адрес/подсеть в `TRUSTED_PROXY_CIDR`.

## История решений

После получения ответов создаётся `SolutionORM` через `SolutionService`.
Все пути ниже имеют внешний префикс `/api` и не ограничиваются Redis/nginx:

- `GET /solutions` — список решений текущего IP.
- `POST /solutions` — сохранить метаданные, вернуть `SolutionReadSchema`, статус 201.
- `DELETE /solutions/{id}` — удалить свою запись, статус 204; ошибки 403/404.
- `GET /solutions/{id}` — словарь с `variant` (`SolutionReadSchema`) и `tasks`
  (прежний словарь ответов платформы, полученный через её сервис).

Чужая запись возвращает 403, отсутствующая — 404. Повторное открытие не создаёт
новую запись. Формат ответов существующих ручек сохранён, задания сериализуются
через `asdict`.

```bash
docker exec ege-solver-local alembic current
docker exec ege-solver-local alembic check
```
