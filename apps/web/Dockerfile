FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/
RUN npm ci --workspace=@egyaus/web --include=dev --no-audit --no-fund
COPY apps/web ./apps/web
ENV NEXT_TELEMETRY_DISABLED=1
ENV API_INTERNAL_URL=http://api:3001
RUN npm run build --workspace=@egyaus/web

FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN useradd --system --create-home --uid 1001 egyaus
COPY --from=build /app/apps/web/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/web/.next ./.next
COPY --from=build /app/apps/web/public ./public
COPY --from=build /app/apps/web/next.config.ts ./
RUN mkdir -p .next/cache && chown -R egyaus:egyaus .next/cache
USER egyaus
EXPOSE 3000
CMD ["npm", "run", "start"]
