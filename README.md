# University Results Processing Portal

A role-bounded university results processing portal built with **Django + DRF** (`backend/`) and **Next.js + shadcn/ui + TanStack + Zustand** (`frontend/`).

## Roles

- **Super Admin (`SUPER_ADMIN`)**: Configures departments, academic sessions, semesters, courses, users, enrollments, reviews submitted results, publishes or returns results to draft, and inspects score audit logs.
- **Lecturer (`LECTURER`)**: Views assigned courses, enters CA (0–30) and Exam (0–70) scores inline or via CSV upload, and submits course results for approval.
- **Student (`STUDENT`)**: Views published results filtered by semester, GPA/CGPA summary, and prints an official result slip.

## Backend Setup (`backend/`)

Always use the project virtual environment in `backend/.venv` so Django 5.2 and DRF 3.18 resolve cleanly without conflicting with global Python packages:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # then fill in values
```

Run checks, migrations, demo seed, tests, and the dev server:

```bash
.venv/bin/python manage.py check
.venv/bin/python manage.py migrate
.venv/bin/python manage.py seed_demo
.venv/bin/pytest
```

Demo accounts created by `seed_demo` (password `password123`): super admin `STF001`, lecturers `STF002`/`STF003`, and students `2001020304`/`MAT001`/`MAT002`/`MAT003`. New accounts are added by a super admin under **Academic Setup** in the portal; there is no public sign-up page.

```bash
.venv/bin/python manage.py runserver
```

## Backend Deployment (`backend/`)

The backend ships with a production `Dockerfile` (Gunicorn + WhiteNoise, non-root user) and a root `docker-compose.yml` that provisions PostgreSQL.

1. Create the environment file:

   ```bash
   cp backend/.env.example backend/.env
   ```

2. Set at minimum `DJANGO_SECRET_KEY` to a long random value, `DJANGO_DEBUG=false`, the public hosts in `DJANGO_ALLOWED_HOSTS`, and (for HTTPS) `DJANGO_CSRF_TRUSTED_ORIGINS`, `DJANGO_SECURE_SSL_REDIRECT=true`, and `DJANGO_SECURE_HSTS_SECONDS=31536000`. Configure the `EMAIL_*` settings and `FRONTEND_URL` so password reset links work.

3. Start the stack:

   ```bash
   docker compose up -d --build
   docker compose exec backend python manage.py createsuperuser
   ```

   The backend listens on `http://localhost:8000`. Migrations and `collectstatic` run automatically on container start, and static files are served by WhiteNoise.

4. Verify readiness:

   ```bash
   curl http://localhost:8000/api/health/
   # {"status": "ok", "database": "reachable"}
   ```

Set `POSTGRES_DB`, `POSTGRES_USER`, and `POSTGRES_PASSWORD` in the shell or a root `.env` file to override the compose defaults. If `POSTGRES_DB` is empty for a non-container deployment, Django falls back to SQLite.

For a non-container deployment, run:

```bash
python manage.py migrate --noinput
python manage.py collectstatic --noinput
gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 3
```

## Frontend Setup (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```
