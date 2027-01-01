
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

FROM redis/redisinsight:3.0.3 AS redisinsight

FROM adminer:4.8.1 AS adminer

FROM python:3.12-slim

RUN apt-get update && apt-get install -y \
    nginx \
    supervisor \
    gettext-base \
    postgresql \
    php-cli \
    php-pgsql \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /var/log/supervisor /var/log/nginx \
        /opt/redisinsight/bin \
        /opt/redisinsight/lib \
        /opt/redisinsight/app \
        /data \
    && useradd --system \
        --home-dir /data \
        --no-create-home \
        --shell /usr/sbin/nologin \
        redisinsight \
    && chown -R redisinsight:redisinsight /data

COPY --from=frontend-build /app/frontend/dist /usr/share/nginx/html
COPY --from=adminer /var/www/html /opt/adminer
COPY --from=redis /redis/ /opt/redis/

COPY --from=redisinsight /usr/local/bin/node /opt/redisinsight/bin/node
COPY --from=redisinsight /usr/src/app/redisinsight /opt/redisinsight/app/redisinsight
COPY --from=redisinsight /lib/ld-musl-x86_64.so.1 /opt/redisinsight/lib/ld-musl-x86_64.so.1
COPY --from=redisinsight /lib/libssl.so.3 /opt/redisinsight/lib/libssl.so.3
COPY --from=redisinsight /lib/libcrypto.so.3 /opt/redisinsight/lib/libcrypto.so.3
COPY --from=redisinsight /lib/libz.so.1.3.1 /opt/redisinsight/lib/libz.so.1
COPY --from=redisinsight /usr/lib/libstdc++.so.6.0.32 /opt/redisinsight/lib/libstdc++.so.6
COPY --from=redisinsight /usr/lib/libgcc_s.so.1 /opt/redisinsight/lib/libgcc_s.so.1
RUN ln -s ld-musl-x86_64.so.1 \
        /opt/redisinsight/lib/libc.musl-x86_64.so.1

WORKDIR /app/backend
COPY --from=backend-build /app/backend/.venv /app/backend/.venv
COPY --from=backend-build /app/backend /app/backend
ENV PATH="/app/backend/.venv/bin:$PATH"

COPY nginx/nginx.conf /etc/nginx/nginx.conf.template
COPY nginx/render-proxies.conf /etc/nginx/render-proxies.conf.template
COPY supervisord.conf /etc/supervisor/conf.d/supervisord.conf

ENV NODE_ENV=production \
    RI_BUILD_TYPE=DOCKER_ON_PREMISE \
    RI_SERVE_STATICS=true \
    RI_APP_HOST=0.0.0.0 \
    RI_APP_PORT=5540 \
    RI_APP_FOLDER_ABSOLUTE_PATH=/data \
    RI_PROXY_PATH=redisinsight \
    RI_SOCKET_PROXY_PATH=redisinsight \
    RI_ENCRYPTION_KEYTAR=false \
    RI_ACCEPT_TERMS_AND_CONDITIONS=true \
    RI_STDOUT_LOGGER=true \
    RI_FILES_LOGGER=false \
    TRUSTED_PROXY_CIDR=127.0.0.1 \
    PORT=10000
ENV POSTGRES_HOST=127.0.0.1 PGDATA=/var/lib/postgresql/data ADMINER_DEFAULT_SERVER=127.0.0.1
VOLUME ["/var/lib/postgresql/data"]
EXPOSE 10000 5540 8081

CMD ["/bin/sh", "-c", "if [ \"$RENDER\" = true ]; then cp /etc/nginx/render-proxies.conf.template /etc/nginx/render-proxies.conf; else : > /etc/nginx/render-proxies.conf; fi && envsubst '$PORT $TRUSTED_PROXY_CIDR' < /etc/nginx/nginx.conf.template > /etc/nginx/nginx.conf && exec /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf"]
