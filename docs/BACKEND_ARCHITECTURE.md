# BACKEND ARCHITECTURE — DJANGO MODULAR MONOLITH

## 1. Architectural Style
The backend is a **Django + Django REST Framework (DRF) Modular Monolith** using **Simple JWT** for authentication and **PostgreSQL** for persistence.
- **Thin Views, Fat Services:** DRF `APIView` / `ViewSet` classes handle *only* HTTP parsing, permission checks, serializer validation, and HTTP status mapping.
- **Domain Service Layer:** Every Django app exposes a `services.py` module (or `services/` package) containing pure business logic, database transactions (`@transaction.atomic`), and cross-app orchestration.
- **Strict App Boundaries:** Apps communicate through explicit service functions rather than reaching directly into another app's models for writes.

---

## 2. Django Application Map (11 Apps)

```text
backend/
├── config/                     # Settings, URLs, WSGI/ASGI, Simple JWT config
└── apps/
    ├── accounts/               # Users, JWT auth, roles (student, instructor, admin)
    ├── students/               # Student profiles, Practice Brand profiles, enrollment
    ├── curriculum/             # Phases, Modules (01-18), Lessons, Activities, Rubrics
    ├── learning/               # Active workspace orchestration & content delivery
    ├── progress/               # Authoritative Module & Step progression state machine
    ├── assessments/            # Quizzes, deterministic validators, AI-rubric triggers, Results
    ├── submissions/            # Drafts, final deliverables, Capstone dossiers, file refs
    ├── simulators/             # Reusable Simulator Engine, configs, sessions, outputs
    ├── ai_services/            # Backend LLM abstraction, prompt templates, quotas, logs
    ├── notifications/          # Email/in-app alerts & n8n webhook dispatcher
    └── administration/         # Cohort management, instructor review overrides, analytics
```

### App Responsibilities

| Django App | Core Responsibility | Key Models / Services |
|---|---|---|
| **`accounts`** | User identity, registration, login, Simple JWT token issuance/refresh, role-based permissions. | `User` (custom `AbstractUser`), `AuthService` |
| **`students`** | Student onboarding profile, **Course Enrollment**, and persistent **Practice Brand** (M01–M18). | `StudentProfile`, `CourseEnrollment`, `PracticeBrand`, `BrandService` |
| **`curriculum`** | Immutable/versioned course structure: 4 Phases, 18 Modules, Lessons, Activities, Quiz Questions, Rubrics. | `Phase`, `Module`, `Lesson`, `Activity`, `AssessmentRubric` |
| **`learning`** | Aggregates the student's current module payload (lesson + activity + draft + latest result) while enforcing access rules. | `WorkspaceService.get_module_workspace(student, module_num)` |
| **`progress`** | **Single Source of Truth** for what is unlocked, in-progress, or mastered (`ModuleProgress`, `LearningStepProgress`). | `ProgressionService` (unlock, advance, revisit checks) |
| **`assessments`** | Runs concept quizzes, deterministic math/constraint validators, and compiles `AssessmentAttempt` → `AssessmentResult`. | `AssessmentAttempt`, `AssessmentResult`, `EvaluationService` |
| **`submissions`** | Manages auto-saved drafts, final module deliverables, and M18 Capstone assemblies/portfolios. | `Submission`, `CapstoneSubmission`, `SubmissionService` |
| **`simulators`** | Polymorphic simulator registry, input validation, business rules, execution engine, and result storage. | `SimulatorConfig`, `SimulatorSession`, `SimulatorOutput`, `SimulatorRunnerService` |
| **`ai_services`** | Provider abstraction (OpenAI/Anthropic/Gemini), backend-only API keys, prompt templates, token quotas, and `AIInteraction` logs. | `AIProviderRegistry`, `PromptTemplate`, `AIInteraction`, `QuotaService` |
| **`notifications`** | Dispatches milestone/feedback notifications and triggers **n8n** webhooks (with HMAC signatures). | `Notification`, `WebhookDispatcherService` |
| **`administration`** | Instructor review queue, manual grade overrides, cohort progress aggregations, and AI cost governance. | `InstructorReview`, `CohortAnalyticsService` |

---

## 3. Service Layer & Cross-App Communication

```mermaid
flowchart TB
    View["DRF APIView (Thin Controller)"]
    LearnSvc["learning.WorkspaceService"]
    ProgSvc["progress.ProgressionService"]
    SubSvc["submissions.SubmissionService"]
    AssessSvc["assessments.EvaluationService"]
    SimSvc["simulators.SimulatorRunnerService"]
    AISvc["ai_services.AIGatewayService"]
    NotifSvc["notifications.WebhookDispatcherService"]

    View --> LearnSvc
    View --> SubSvc
    View --> AssessSvc
    View --> SimSvc
    View --> AISvc

    LearnSvc -->|"Check Access"| ProgSvc
    AssessSvc -->|"On Pass: Mark Mastered & Unlock Next"| ProgSvc
    AssessSvc -->|"Read Simulator Outputs"| SimSvc
    AssessSvc -->|"Optional Advisory Feedback"| AISvc
    ProgSvc -->|"Emit Milestone Event"| NotifSvc
```

### Design Rules Enforced in Code Structure
1. **No Business Logic in Serializers/Views:** Serializers validate *shape and types*; `services.py` validates *domain rules* (e.g., "Can this student submit Module 06?" or "Does this RSA have ≤30-char headlines?").
2. **Atomic Mastery Transitions:** When `EvaluationService.grade_attempt()` determines a pass, it calls `ProgressionService.complete_module_and_unlock_next()` inside `transaction.atomic()` so an assessment result and module unlock never drift out of sync.
3. **n8n Integration Boundary:** `notifications.WebhookDispatcherService` emits signed events (`module.mastered`, `capstone.submitted`, `workflow.test_run`) to n8n. Incoming n8n callbacks hit dedicated webhook endpoints verified via shared HMAC secret, never bypassing JWT/role checks for student routes.
