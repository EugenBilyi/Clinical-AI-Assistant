# Clinical NIS Backend

The new backend runs in Docker. The database foundation is implemented:

- FastAPI application with a database-backed health endpoint;
- PostgreSQL 17;
- SQLAlchemy database connection;
- SQLAlchemy domain metadata for all 19 application tables;
- Alembic baseline and reproducible domain schema migration.

Clinical API routes and authentication are added separately.

## Start

Run from the repository root:

```bash
docker compose up -d --build
```

The frontend is available at `http://localhost:3000` and the API at
`http://localhost:8000`.

## Check the database connection

```bash
curl http://localhost:8000/health
```

Expected response:

```json
{"status":"ok","database":"connected"}
```

## Migrations

Apply all migrations:

```bash
docker compose exec backend alembic upgrade head
```

Check the current revision:

```bash
docker compose exec backend alembic current
```

The application schema revision is:

```text
0008_user_date_format
```

ORM metadata drift can be checked with:

```bash
docker compose exec backend alembic check
```

The schema guarantees that:

- a visit linked to an appointment cannot use a different patient or doctor;
- a medical record cannot reference a different patient than its visit;
- completed records contain all required clinical fields and completion metadata;
- `updated_at` is refreshed for ORM and direct-SQL updates.
- only one active rodné číslo can exist for one patient;
- overlapping appointment checks serialize per doctor in the backend.

## API surface

The backend currently provides:

- authentication and server-side sessions;
- administrator user/role management;
- patient search and administrative profile management;
- appointments with history and overlap validation;
- visits, medical records, amendments, allergies, therapies and vital signs;
- administrator-only audit queries.

Doctors can filter their visit list by appointment using
`GET /api/visits?appointment_id=<uuid>`.

The administrator audit endpoint supports `actor_search` (name, email or ID),
`patient_search` (name or ID), and the existing exact ID filters. Names are
current account and patient details, not historical snapshots.
`GET /api/audit/event-types` lists supported and previously recorded event types.

OpenAPI is available at `http://localhost:8000/docs`.

Initial user accounts from `initial_data.sql` are:

- `admin@example.com`
- `registrar@example.com`
- `doctor1@example.com`
- `doctor2@example.com`
- `doctor3@example.com`

Their temporary development password is `ChangeMe123!`. A forced password
change is required before role-protected endpoints become available.

The same accounts are used by the frontend. Once changed locally, the new
password is persistent in the development PostgreSQL volume.

## Tests

```bash
docker compose exec backend pytest -q
docker compose exec backend ruff check src tests migrations/versions
```

Tests create and remove an isolated `clinical_nis_test` database; they do not
truncate the application database.

## Initial application data

`initial_data.sql` is a transaction-safe, one-time load of the project's
application dataset. It does not truncate or delete existing domain data.

From the repository root, run it only against an empty migrated database:

```bash
docker compose exec -T db psql -v ON_ERROR_STOP=1 \
  -U clinical -d clinical_nis < backend/initial_data.sql
```

The script creates 5 users, 100 patients and their linked scheduling, visit,
medical-history and audit records.

## Logs and shutdown

```bash
docker compose logs -f backend
docker compose down
```

`docker compose down` does not remove the external `nis-postgres-data` volume.
