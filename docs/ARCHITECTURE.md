# SYSTEM ARCHITECTURE — DIGITAL MARKETING WITH AGENTIC AI PLATFORM

## 1. Architectural Overview
The **Digital Marketing with Agentic AI — Interactive Learning Platform** is designed as a **layered, modular monolith** backend paired with a **feature-sliced Single-Page Application (SPA)** frontend, backed by **PostgreSQL** and **n8n** for asynchronous workflow automation.

### Core Architectural Principles
1. **Backend-Authoritative Progression:** The frontend never decides whether a student passed an assessment, mastered a module, or unlocked the next module. All state transitions are computed and persisted in Django's `progress` and `assessments` service layers.
2. **Modular Monolith over Premature Microservices:** Django apps are strictly bounded by domain (`accounts`, `students`, `curriculum`, `learning`, `progress`, `assessments`, `submissions`, `simulators`, `ai_services`, `notifications`, `administration`) with service-layer interfaces so domains remain decoupled without distributed-system overhead.
3. **Reusable Simulator Engine:** All digital marketing simulators (V1 Landing Page/CRO through V2 CRM & Security) share a single polymorphic execution pipeline (Config → Validation → Business Rules → Engine → Result Storage → Analysis → Assessment Integration).
4. **Zero-Trust AI & Key Isolation:** All LLM API keys live exclusively on the backend inside `ai_services`. AI never directly mutates official grades or unlocks modules; it acts as a sandboxed assistant/advisor whose outputs are audited by deterministic rules or human/instructor gates.
5. **Fixed Linear Student Path:** No module-selection catalog exists. Routing and API responses enforce `Module 01 → Module 02 → ... → Module 18`.

---

## 2. Technology Stack

| Layer | Technology | Role |
|---|---|---|
| **Frontend** | React, TypeScript, Vite | Fast SPA build & strongly typed UI |
| **UI & Styling** | Tailwind CSS, shadcn/ui | Accessible, consistent component primitives |
| **Routing & Charts** | React Router, Recharts | Linear route guards & analytics/simulator visualizations |
| **Backend API** | Python, Django, Django REST Framework (DRF) | Modular monolith, REST APIs, service layer |
| **Authentication** | Simple JWT (`djangorestframework-simplejwt`) | Stateless access/refresh JWT tokens with role claims |
| **Database** | PostgreSQL | Relational integrity, JSONB for simulator configs/outputs |
| **Automation** | n8n | Webhook-driven workflows, scheduled notifications, M14–M18 automation sandbox |

---

## 3. High-Level System Diagram

```mermaid
flowchart TB
    User["Student / Instructor / Admin Browser"]

    subgraph FE["Frontend SPA (React + Vite + TypeScript)"]
        Router["React Router + Progression Route Guards"]
        UI["Feature Modules (Tailwind + shadcn/ui + Recharts)"]
        State["Global State (Auth, Progression, Brand) + API Client"]
        Router --> UI --> State
    end

    subgraph BE["Backend Modular Monolith (Django + DRF + Simple JWT)"]
        API["DRF ViewSets / APIViews (Thin Controllers)"]
        Services["Domain Service Layers (Progress, Assessment, Simulator, AI)"]
        ORM["Django ORM"]
        API --> Services --> ORM
    end

    subgraph Data["Persistence & External Services"]
        PG["PostgreSQL Database"]
        N8N["n8n Automation Engine"]
        LLM["External LLM Providers (OpenAI / Anthropic / Gemini)"]
    end

    User -->|"HTTPS"| FE
    State -->|"REST JSON + JWT"| API
    ORM --> PG
    Services -->|"Webhooks / REST"| N8N
    N8N -->|"Signed Callbacks"| API
    Services -->|"Backend-Only API Keys"| LLM
```

---

## 4. Cross-Cutting Concerns
- **Security & Auth:** Short-lived JWT access tokens + rotating refresh tokens; role-based permissions (`student`, `instructor`, `admin`); CORS restricted to SPA origin; rate limiting on auth and AI endpoints.
- **Data Privacy (DPDP / GDPR):** Practice Brand and sandbox PII are isolated per student; no real customer PII is required or sent to external LLMs without anonymization.
- **n8n Integration:** Used for (a) platform-level async notifications (welcome emails, mastery milestones, instructor review alerts) and (b) V2/V3 workflow automation sandboxes (Modules 14–18) via signed webhook tokens.
- **Observability:** Structured JSON logging per request, AI token/cost ledger per student, and simulator execution audit trails.
