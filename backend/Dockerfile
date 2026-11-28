FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production \
    BACKEND_HOST=0.0.0.0 \
    BACKEND_PORT=8788 \
    BACKEND_DATA_FILE=/app/data/realitycheck.json \
    WEB_RESEARCH_PROVIDER=webrouter \
    WEBROUTER_PYTHON=/app/.venv/bin/python
WORKDIR /app
RUN apt-get update \
    && apt-get install --no-install-recommends -y python3 python3-venv \
    && rm -rf /var/lib/apt/lists/* \
    && python3 -m venv /app/.venv
COPY python/requirements.txt ./python/requirements.txt
RUN /app/.venv/bin/pip install --no-cache-dir -r python/requirements.txt
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY python ./python
COPY assets ./assets
RUN mkdir -p /app/data && chown -R node:node /app
USER node
EXPOSE 8788
VOLUME ["/app/data"]
CMD ["node", "dist/http/server.js"]
