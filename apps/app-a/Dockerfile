FROM node:24-slim AS builder
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/app-a/package.json ./apps/app-a/package.json
COPY packages/pack-a/package.json ./packages/pack-a/package.json
COPY packages/pack-b/package.json ./packages/pack-b/package.json
RUN corepack enable && pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter app-a build

FROM gcr.io/distroless/nodejs24-debian12
WORKDIR /app
COPY --from=builder /app/apps/app-a/.next/standalone ./
COPY --from=builder /app/apps/app-a/.next/static ./apps/app-a/.next/static
COPY --from=builder /app/apps/app-a/public ./apps/app-a/public
ENV PORT=3000
EXPOSE 3000
CMD ["apps/app-a/server.js"]
