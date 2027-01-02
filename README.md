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
# database (MySQL 8, port 3308) and Kafka (port 9092) in Docker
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

## Run everything in Docker

```bash
cp backend/.env.example backend/.env   # set JWT secrets (DATABASE_URL and KAFKA_BROKERS are set by compose)
docker compose --profile app up -d --build
docker compose exec backend npm run db:seed        # roles + admin@mansio.com / admin123
docker compose exec backend npm run db:seed-demo   # optional: demo guests and bookings
# http://localhost:8080
```

The backend applies the migrations when it starts. nginx serves the frontend and passes `/api` to the backend, so the backend has no public port. For card payments, set `VITE_STRIPE_PUBLISHABLE_KEY` in your shell or in a root `.env` before building.

`docker compose up -d` without the profile still starts only the database and Kafka, for running the app with npm.

## CI/CD

`.github/workflows/ci.yml` runs on every push to `main` (GitHub Actions):

1. Backend typecheck and tests, frontend build, ETL and Spark tests.
2. When all pass, it builds the backend, frontend, ETL and Spark images and pushes them to `ghcr.io/elsahalili5/mansio-*`, tagged `latest` and with the commit SHA.

Results are in the repository's Actions tab.

## Live events

The backend sends an event to the Kafka topic `hotel-events` when a reservation, payment or room status changes. It also reads the topic and streams the events to the dashboard home.

This needs `KAFKA_BROKERS="localhost:9092"` in `backend/.env`. Without it, or when Kafka is down, everything else works the same.

```bash
# see the raw events
docker exec mansio-kafka /opt/kafka/bin/kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic hotel-events --from-beginning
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
