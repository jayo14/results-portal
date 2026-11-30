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
```

Run checks, migrations, demo seed, tests, and the dev server:

```bash
.venv/bin/python manage.py check
.venv/bin/python manage.py migrate
.venv/bin/python manage.py seed_demo
.venv/bin/pytest
.venv/bin/python manage.py runserver
```

## Frontend Setup (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```
