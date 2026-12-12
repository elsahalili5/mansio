# Mansio

Full-stack app: React + Tailwind frontend, Node (Express) + Prisma backend.

## Structure

- `frontend/`: Vite, React 19, TanStack Router + Query, Tailwind CSS v4
- `backend/`: Express 5, Prisma 7 (MariaDB/MySQL)
- `shared/`: types shared by frontend and backend (`@mansio/shared`)

## Setup

```bash
# database (MySQL 8 in Docker, port 3308)
docker compose up -d

# backend
cd backend
cp .env.example .env   # set JWT secrets
npm install
npm run db:migrate
npm run db:seed        # roles + admin@mansio.com / admin123
npm run dev            # http://localhost:5000

# frontend
cd frontend
cp .env.example .env.local
npm install
npm run dev            # http://localhost:3000
```
