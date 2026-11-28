FROM node:24-alpine AS build
RUN apk add --no-cache python3 make g++
WORKDIR /app
COPY package.json package-lock.json ./
COPY scripts/package.json scripts/
COPY server/package.json server/
COPY web/package.json web/
RUN npm ci
COPY tsconfig.base.json ./
COPY server server
COPY web web
RUN npm run build -w server -w web
# Nur Produktions-Abhaengigkeiten des Servers (native Module hier kompilieren)
RUN rm -rf node_modules && npm ci --omit=dev -w server

FROM node:24-alpine AS runtime
ENV NODE_ENV=production \
    DB_PATH=/data/rezeptindex.db \
    DATA_DIR=/app/server/data \
    WEB_DIST=/app/web/dist \
    PORT=3000
WORKDIR /app
COPY package.json ./
COPY server/package.json server/
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/server/dist server/dist
COPY --from=build /app/web/dist web/dist
COPY server/data server/data
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 3000
VOLUME /data
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://localhost:3000/healthz || exit 1
CMD ["node", "server/dist/index.js"]
