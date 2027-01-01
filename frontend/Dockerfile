# Build from the repository root: docker build -f frontend/Dockerfile .
FROM node:24-slim AS build
WORKDIR /app

# The frontend imports types, schemas and enums from backend/src through shared/,
# so the backend dependencies and the generated Prisma client are needed to build it.
ARG DATABASE_URL=mysql://build@localhost:3306/build
COPY shared/package.json shared/
COPY backend/package.json backend/package-lock.json backend/prisma.config.ts backend/
COPY backend/prisma backend/prisma
RUN cd backend && npm ci

COPY frontend/package.json frontend/package-lock.json frontend/
RUN cd frontend && npm ci

COPY shared shared
COPY backend backend
COPY frontend frontend

# The app calls /api on its own origin and nginx passes it to the backend.
ARG VITE_API_BASE_URL=/api
ARG VITE_STRIPE_PUBLISHABLE_KEY=
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL VITE_STRIPE_PUBLISHABLE_KEY=$VITE_STRIPE_PUBLISHABLE_KEY
RUN cd frontend && npm run build

FROM nginx:1.29-alpine
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 80
