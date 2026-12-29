# API DESIGN — DJANGO REST FRAMEWORK + SIMPLE JWT

## 1. API Conventions
- **Base Path:** `/api/v1/`
- **Authentication:** `Authorization: Bearer <access_token>` (Simple JWT). Refresh token rotation enabled.
- **Standard Error Envelope:**
  ```json
  {
    "error": {
      "code": "MODULE_LOCKED",
      "message": "Complete and pass Module 01 before accessing Module 02.",
      "details": {}
    }
  }
  ```
- **Pagination:** Standard DRF `PageNumberPagination` (`page`, `page_size`) on list endpoints (logs, admin cohorts).

---

## 2. Endpoint Groups

### 2.1 Authentication (`/api/v1/auth/`)
| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/auth/register/` | Register student account, create `StudentProfile`, and return `{user, profile, tokens}`. |
| `POST` | `/auth/login/` | Authenticate email/password; return `{user, profile, tokens}`. |
| `POST` | `/auth/logout/` | Blacklist refresh token and end session. |
| `POST` | `/auth/token/refresh/` | Rotate refresh token and issue new access token. |
| `GET, PATCH` | `/auth/me/` | Return or update current user and permitted `StudentProfile` fields. |
| `POST` | `/auth/change-password/` | Verify current password and update password hash. |

### 2.2 Student & Practice Brand (`/api/v1/students/`)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/students/practice-brand/` | Fetch student's persistent Practice Brand profile. |
| `PUT` | `/students/practice-brand/` | Create or update Practice Brand (initialized in M01, referenced in M02–M18). |
| `GET` | `/students/checklist/` | Return 18-module Course Completion Checklist with mastery statuses. |

### 2.3 Progression & Learning Workspace (`/api/v1/learning/` & `/api/v1/progress/`)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/progress/overview/` | Return `current_module_number`, `current_step`, phase progress, and lock status for M01–M18. |
| `GET` | `/learning/modules/{number}/workspace/` | Fetch lesson, activity, draft submission, and latest simulator/assessment state. Returns `403 MODULE_LOCKED` if `number > current_module_number`. |
| `POST` | `/progress/modules/{number}/steps/complete/` | Mark a lesson/reading step complete (`LearningStepProgress`). |

### 2.4 Submissions (`/api/v1/submissions/`)
| Method | Endpoint | Purpose |
|---|---|---|
| `PUT` | `/submissions/modules/{number}/draft/` | Auto-save deliverable draft (`payload_json`, `attachments_json`). |
| `POST` | `/submissions/modules/{number}/submit/` | Finalize deliverable submission for assessment. |
| `GET` | `/submissions/vault/` | List all mastered module deliverables for the student. |

### 2.5 Simulators (`/api/v1/simulators/`)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/simulators/modules/{number}/session/` | Get or initialize `SimulatorSession` pre-populated with Practice Brand context. |
| `PUT` | `/simulators/sessions/{id}/draft/` | Save intermediate simulator inputs (`input_state_json`). |
| `POST` | `/simulators/sessions/{id}/run/` | Execute validation + business rules + simulation engine; persist and return `SimulatorOutput`. |
| `GET` | `/simulators/sessions/{id}/outputs/` | Retrieve historical simulation runs for comparison. |

### 2.6 Assessments (`/api/v1/assessments/`)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/assessments/modules/{number}/quiz/` | Fetch concept quiz questions (without answer keys). |
| `POST` | `/assessments/modules/{number}/attempt/` | Submit quiz answers + reference latest submission/simulator output; backend computes `AssessmentResult` and unlocks `number + 1` if passed. |
| `GET` | `/assessments/attempts/{id}/result/` | Retrieve detailed score breakdown, rule violations, and remediation feedback. |

### 2.7 AI Services (`/api/v1/ai/`)
| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/ai/compare/` | (M10) Run a prompt across 2+ backend-configured models and log `AIInteraction`. |
| `POST` | `/ai/prompt-lab/run/` | (M11) Execute structured prompt template with Practice Brand injection & format validation. |
| `POST` | `/ai/agent/simulate/` | (M12–M17) Run sandboxed agent step / workflow node with HITL & token-quota enforcement. |
| `GET` | `/ai/quota/` | Return student's remaining daily/monthly AI token quota. |

### 2.8 Capstone (`/api/v1/capstone/`)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/capstone/assembler/` | Aggregate mastered M01–M17 deliverables into Capstone Dossier draft. |
| `PUT` | `/capstone/` | Save Capstone edits, demo video URL, presentation deck URL, and portfolio slug. |
| `POST` | `/capstone/publish/` | Submit Capstone for final mastery check and publish public portfolio case study (once approved). |
| `GET` | `/portfolio/{slug}/` | Public read-only endpoint rendering the student's published case study. |

### 2.9 Administration & Webhooks (`/api/v1/admin/` & `/api/v1/webhooks/`)
| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/admin/cohorts/analytics/` | Cohort completion rates, bottleneck modules, and AI usage metrics. |
| `GET` | `/admin/reviews/` | List submissions/Capstones pending instructor review. |
| `POST` | `/admin/reviews/{attempt_id}/override/` | Instructor approval/revision decision on `AssessmentResult`. |
| `POST` | `/webhooks/n8n/callback/` | HMAC-verified endpoint receiving async workflow results from n8n. |
