FROM node:24-bookworm-slim AS base
WORKDIR /app
RUN npm install -g pnpm@12.8.1
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages ./packages
COPY apps/api/package.json ./apps/api/package.json
COPY apps/web/package.json ./apps/web/package.json
RUN pnpm install --frozen-lockfile
FROM base AS api
COPY apps/api ./apps/api
RUN pnpm --filter api build && mkdir -p /data/photos && chown node:node /data/photos
USER node
CMD ["node","apps/api/dist/main.js"]
FROM base AS web
ARG PUBLIC_ORIGIN
ENV MEDIA_API_ORIGIN=http://api:3001
ENV NEXT_PUBLIC_API_URL=${PUBLIC_ORIGIN}/api/v1 NEXT_PUBLIC_CHAT_URL=${PUBLIC_ORIGIN}/chat NEXT_TELEMETRY_DISABLED=1
COPY apps/web ./apps/web
RUN pnpm --filter web build && chmod -R a+rX apps/web packages && chown -R node:node apps/web/.next
USER node
WORKDIR /app/apps/web
CMD ["node","node_modules/next/dist/bin/next","start","--hostname","0.0.0.0"]
