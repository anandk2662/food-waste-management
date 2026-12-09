# Demand-Aware Food Service & Waste Management System

Students and faculty pre-order campus meals and collect them with a digital token.
Kitchen staff see real demand before cooking, verify tokens at pickup, sell surplus
at the counter, and record waste and redistribution.

| Part | Folder | Default URL |
|---|---|---|
| Student / faculty portal | `frontend/` | http://localhost:3000 |
| Kitchen / counter / admin portal | `ktn_frontend/` | http://localhost:3001 |
| REST API (FastAPI) | `backend/app/` | http://localhost:8000/docs |
| Database (PostgreSQL) | `database/` | `localhost:5432` |

**Tech stack:** Next.js, TypeScript, Tailwind CSS, FastAPI, Pydantic, PostgreSQL, pytest.

## Prerequisites

- [Bun](https://bun.sh) 1.x
- Python 3.12+
- PostgreSQL 13+, or Docker

## Setup

### 1. Database

With Docker:

```bash
docker compose up -d
```

Or with a local PostgreSQL install, create the user and database:

```bash
psql -U postgres -c "CREATE ROLE luffy LOGIN PASSWORD 'luffy';"
psql -U postgres -c "CREATE DATABASE food OWNER luffy;"
```

### 2. Backend

```bash
cd backend/app
cp .env.example .env            # Windows: copy .env.example .env
python -m venv .venv
source .venv/bin/activate       # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python ../../database/seed/seed.py
```

The seed script creates all tables and loads demo data. You can run it again at any
time; it refreshes today's menus so pre-order windows are open.

### 3. Frontends

```bash
cd frontend && bun install
cd ../ktn_frontend && bun install
```

## Running

Start each part in its own terminal:

```bash
# API
cd backend/app && python -m fastapi dev main.py --port 8000

# Student portal
cd frontend && bun run dev

# Kitchen portal
cd ktn_frontend && bun run dev --port 3001
```

(Activate the backend virtual environment first.)

### Tests

```bash
cd backend/app
python -m pytest ../tests
```

## Demo accounts

All passwords are `password123`.

| Portal | Login ID | Role |
|---|---|---|
| Student | `STU-2026-0418` | Student |
| Student | `FAC-2026-0112` | Faculty |
| Kitchen | `KTN-CHEF-04` | Kitchen staff |
| Kitchen | `CNT-POS-01` | Counter (select "Counter Person") |
| Kitchen | `ADM-OPS-01` | Admin (select "Admin") |

## How it works

1. A student pre-orders a dish and receives a token code (e.g. `FWR-LCH-1234`).
2. **Demand & Prep** shows pre-orders per dish and portion; staff record planned and prepared quantities.
3. At pickup, staff enter the token code on **Overview** or **Tokens** and mark it collected (or no-show).
4. **Counter POS** sells remaining portions to walk-in customers.
5. **Waste & Surplus** records wasted and redistributed food.
6. Students rate collected meals; ratings and waste trends appear under **Analytics**.

Remaining stock per dish = prepared − collected pre-orders − counter sales − wasted − redistributed.
The API rejects any sale, waste or redistribution entry that exceeds the remaining stock.

## Configuration

Backend settings live in `backend/app/.env` (see `.env.example`):

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret used to sign session tokens; use a long random value |
| `CORS_ORIGINS` | Comma-separated frontend URLs allowed to call the API |

Both frontends read `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`).

## QR code support

Tokens are currently entered by hand. Each token already has a QR payload in the format
`VERDANT:<token code>:<booking id>` (returned by `GET /api/v1/bookings/{id}/token`).

To add QR codes later:

- **Student portal:** render `qr_payload` as a QR image on the pickup page
  (`frontend/app/(student)/pickup/page.tsx`).
- **Kitchen portal:** pass the scanned text into the token field. Both
  `ktn_frontend/lib/token-input.ts` and `POST /api/v1/kitchen/tokens/verify` accept plain
  codes and QR payloads.
