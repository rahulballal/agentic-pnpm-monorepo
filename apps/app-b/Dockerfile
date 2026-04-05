FROM node:24-slim AS builder
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/app-b/package.json ./apps/app-b/package.json
COPY packages/pack-a/package.json ./packages/pack-a/package.json
COPY packages/pack-b/package.json ./packages/pack-b/package.json
RUN corepack enable && pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter app-b build

FROM gcr.io/distroless/nodejs24-debian12
WORKDIR /app
COPY --from=builder /app/apps/app-b/.next/standalone ./
COPY --from=builder /app/apps/app-b/.next/static ./apps/app-b/.next/static
COPY --from=builder /app/apps/app-b/public ./apps/app-b/public
ENV PORT=3000
EXPOSE 3000
CMD ["apps/app-b/server.js"]
