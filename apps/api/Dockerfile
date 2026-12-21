FROM node:24-bookworm-slim AS base
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

FROM base AS build
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
RUN npm ci --workspace=@egyaus/api --include=dev --no-audit --no-fund
COPY apps/api ./apps/api
RUN npm run build --workspace=@egyaus/api

FROM base AS runner
ENV NODE_ENV=production
RUN useradd --system --create-home --uid 1001 egyaus && mkdir -p /data/media && chown egyaus:egyaus /data/media
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/api/package.json ./
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/apps/api/dist-scripts ./dist-scripts
COPY --from=build /app/apps/api/prisma ./prisma
COPY data/initial.json ./data/initial.json
COPY --chmod=755 apps/api/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
EXPOSE 3001
ENTRYPOINT ["docker-entrypoint.sh"]
