# Digital Marketing with Agentic AI — Interactive Learning Platform

A full-stack educational platform teaching **Digital Marketing (Modules 01–09)**, **AI & Prompt Engineering (Modules 10–11)**, **AI Agents & Automation (Modules 12–17)**, and **Capstone Portfolio Delivery (Module 18)** through a strictly sequential, simulator-driven learning experience.

## Monorepo Structure

```text
digital-marketing-agent-platform/
├── frontend/          # React + Vite + TypeScript + Tailwind CSS + shadcn/ui + Recharts
├── backend/           # Django + DRF + Simple JWT + drf-spectacular + PostgreSQL
├── automation/        # n8n workflow definitions & webhook integrations
├── infrastructure/    # Docker, deployment, and environment configs
├── docs/              # Requirements, Curriculum Analysis, and System Architecture
├── scripts/           # Developer & database utility scripts
└── tests/             # Cross-service & end-to-end tests
```

## Quick Start

### 1. Backend Setup (Django)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Set DB_ENGINE=sqlite in .env if running without a local PostgreSQL server
python manage.py migrate
python manage.py runserver
```
- Health endpoint: `http://127.0.0.1:8000/api/v1/health/`
- OpenAPI docs: `http://127.0.0.1:8000/api/docs/`

### 2. Frontend Setup (React + Vite)
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
- App URL: `http://localhost:5173/`

## Documentation
See `docs/` for complete requirement analysis, 18-module curriculum breakdown, database ER schema, progression rules, simulator pipeline, and AI provider architecture.
