# Mansio

Full-stack app: React + Tailwind frontend, Node (Express) + Prisma backend.

## Structure

- `frontend/`: Vite, React 19, TanStack Router + Query, Tailwind CSS v4
- `backend/`: Express 5, Prisma 7 (MariaDB/MySQL)
- `shared/`: types shared by frontend and backend (`@mansio/shared`)
- `etl/`: cleans the app data and a partner CSV, and loads them into the `mansio_dw` database (Python, pandas)
- `spark/`: calculates revenue, occupancy and busiest weeks from `mansio_dw`, finds guest groups and booking patterns, and predicts cancellations (PySpark)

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

## Data jobs

Both run in Docker, after the backend setup above. Run the ETL first: Spark reads what it loads.

```bash
docker compose run --rm --build etl
docker compose run --rm --build spark

# tests
docker compose run --rm --no-deps etl pytest
docker compose run --rm --no-deps spark pytest
```

The jobs only read from `mansio`. Results go to `mansio_dw`, which is refilled on every run.
