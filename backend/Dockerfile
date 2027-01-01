# Build from the repository root: docker build -f backend/Dockerfile .
FROM node:24-slim
WORKDIR /app/backend

# openssl: the Prisma migration engine needs it.
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

# `prisma generate` runs on install and reads prisma.config.ts, which needs a DATABASE_URL.
# It does not connect, so any value works. ARG, so it is not kept in the image.
ARG DATABASE_URL=mysql://build@localhost:3306/build

COPY shared/package.json /app/shared/
COPY backend/package.json backend/package-lock.json backend/prisma.config.ts ./
COPY backend/prisma ./prisma
RUN npm ci

COPY shared /app/shared
COPY backend .

ENV NODE_ENV=production PORT=5000
EXPOSE 5000
HEALTHCHECK --interval=10s --timeout=5s --start-period=20s --retries=5 \
  CMD node -e "fetch('http://localhost:5000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"

CMD ["sh", "-c", "npx prisma migrate deploy && npm start"]
