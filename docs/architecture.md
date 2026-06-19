# System Architecture

## Backend-First Architecture

MedFlow is organized around a FastAPI backend that owns authentication, workflow data, file upload, email notifications, agent orchestration, and persistence.

The frontend should consume stable backend APIs only after backend modules and integration tests are complete.

## Runtime Components

- React/Vite frontend for patient and doctor portals.
- FastAPI backend for APIs and workflow orchestration.
- PostgreSQL database for durable clinical workflow state using the SQLAlchemy `postgresql+psycopg` driver URL.
- LangGraph workflow for manager-agent orchestration.
- Central OpenAI service for model calls.
- SMTP email service for OTP, appointment, and prescription notifications.
- ReportLab PDF service for generated prescriptions.

## Backend Layers

- `api`: HTTP route handlers.
- `schemas`: Pydantic request and response contracts.
- `models`: SQLAlchemy models.
- `services`: reusable business services.
- `agents`: specialized AI agents.
- `langgraph`: workflow graph and state transitions.
- `core`: configuration, security, and shared app setup.
- `database`: engine and session management.
- `tests`: backend test suite.

## AI Boundary

API routes call domain services or the manager agent. They do not call OpenAI directly.

Specialized agents can request model completions only through `app.services.openai_service`.
