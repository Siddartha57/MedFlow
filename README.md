# MedFlow AI

Multi-agent healthcare consultation and workflow platform.

This repository is prepared for backend-first development. The prompt requires a production-style healthcare SaaS workflow, not a simple chatbot, so backend APIs, data models, authentication, notifications, and LangGraph agent orchestration should be completed and tested before frontend work begins.

## Current Status

- Project prompt analyzed and normalized into implementation documents.
- Backend scaffold created under `backend/`.
- Environment template added at `backend/.env.example`.
- Development sequence captured in `docs/development_plan.md`.

## Development Order

1. Backend foundation
2. Authentication and OTP
3. Core healthcare domain modules
4. Agent system with LangGraph supervisor
5. Integration tests
6. Frontend patient and doctor portals
7. End-to-end testing and deployment

## Key Rule

All AI calls must go through a centralized OpenAI service. API routes and individual agents should not call OpenAI directly.

## Current Backend Commands

Run tests:

```powershell
.\.venv\Scripts\python.exe -m pytest
```

Seed sample doctors and availability after configuring `backend/.env`:

```powershell
$env:PYTHONPATH='backend'
.\.venv\Scripts\python.exe backend\app\seed.py
```

Note: keep real credentials in `backend/.env`. The `.env.example` file should stay as placeholders.

Apply database migrations:

```powershell
.\.venv\Scripts\python.exe -m alembic -c backend\alembic.ini upgrade head
```

Create the configured PostgreSQL database if it does not exist:

```powershell
.\.venv\Scripts\python.exe backend\app\create_database.py
```

Preview migration SQL without connecting to the database:

```powershell
.\.venv\Scripts\python.exe -m alembic -c backend\alembic.ini upgrade head --sql
```

Run a database smoke check after migration and seed:

```powershell
.\.venv\Scripts\python.exe backend\app\smoke_check.py
```

Run the API locally:

```powershell
$env:PYTHONPATH='backend'
.\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload
```

Implemented backend endpoints include auth, patient profile/history, doctor availability, doctor queue, appointment booking, diagnostic test ordering, report upload/analysis, clinical summary, prescription creation, prescription PDF download, notification logs, follow-ups, emergency triage, and a LangGraph supervisor consultation endpoint.
