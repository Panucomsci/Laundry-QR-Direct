# ---------- base ----------
FROM node:20-alpine AS base
WORKDIR /app
RUN corepack disable \
 && npm i -g pnpm@9.15.4

# ---------- deps ----------
FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts

# ---------- builder ----------
FROM base AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED=1

# ใช้ cache build ให้เร็วขึ้น
RUN --mount=type=cache,target=/app/.next/cache \
    pnpm build

# ---------- runner ----------
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN apk add --no-cache curl

# สร้าง user แบบกำหนด uid/gid ตายตัว (ปลอดภัยกว่า)
RUN addgroup -g 1001 -S nextjs \
 && adduser -S nextjs -u 1001 -G nextjs

# copy เฉพาะไฟล์ที่จำเป็น
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

# แก้ permission หลัง copy
RUN mkdir -p /app/.next/cache \
 && chown -R nextjs:nextjs /app

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]