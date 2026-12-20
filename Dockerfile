
FROM node:20-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim AS backend-build
WORKDIR /app/backend
RUN pip install --no-cache-dir uv
COPY backend/pyproject.toml backend/uv.lock* ./
RUN uv sync --frozen --no-install-project --no-dev
COPY backend/ ./
RUN uv sync --no-dev

FROM redis:8.0-alpine AS redis

RUN mkdir -p /redis \
    && cp /usr/local/bin/redis-server /redis/ \
    && cp -L /lib/ld-musl-*.so.1 \
             /usr/lib/libssl.so.3 \
             /usr/lib/libcrypto.so.3 \
             /usr/lib/libstdc++.so.6 \
             /usr/lib/libgcc_s.so.1 \
             /redis/

FROM python:3.12-slim

RUN apt-get update && apt-get install -y \
    nginx \
    supervisor \
    gettext-base \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /var/log/supervisor /var/log/nginx

COPY --from=frontend-build /app/frontend/dist /usr/share/nginx/html
COPY --from=redis /redis/ /opt/redis/

RUN printf '%s\n' \
    '#!/bin/sh' \
    'if [ -f /etc/secrets/.env ]; then' \
    '  ENV_FILE=/etc/secrets/.env' \
    'elif [ -f /app/backend/.env ]; then' \
    '  ENV_FILE=/app/backend/.env' \
    'else' \
    '  ENV_FILE=' \
    'fi' \
    'if [ -n "$ENV_FILE" ]; then' \
    '  ENV_FILE_LF="$(mktemp)"' \
    '  tr -d "\r" < "$ENV_FILE" > "$ENV_FILE_LF"' \
    '  set -a' \
    '  . "$ENV_FILE_LF"' \
    '  set +a' \
    '  rm -f "$ENV_FILE_LF"' \
    'fi' \
    ': "${REDIS_PASSWORD:?REDIS_PASSWORD is required. Provide it via /etc/secrets/.env or /app/backend/.env}"' \
    'exec /opt/redis/ld-musl-*.so.1 --library-path /opt/redis /opt/redis/redis-server --bind 127.0.0.1 --port "${REDIS_PORT:-6379}" --requirepass "$REDIS_PASSWORD" --save "" --appendonly no' \
    > /usr/local/bin/redis-start \
    && chmod +x /usr/local/bin/redis-start

WORKDIR /app/backend
COPY --from=backend-build /app/backend/.venv /app/backend/.venv
COPY --from=backend-build /app/backend /app/backend
ENV PATH="/app/backend/.venv/bin:$PATH"

COPY nginx/nginx.conf /etc/nginx/nginx.conf.template
COPY supervisord.conf /etc/supervisor/conf.d/supervisord.conf

ENV PORT=10000
EXPOSE 10000

CMD ["/bin/sh", "-c", "envsubst '$PORT' < /etc/nginx/nginx.conf.template > /etc/nginx/nginx.conf && /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf"]
