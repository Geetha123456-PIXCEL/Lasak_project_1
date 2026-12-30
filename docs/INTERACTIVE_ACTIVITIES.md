# INTERACTIVE PRACTICAL ACTIVITY ENGINE

## 1. Architecture Overview
A single, reusable activity engine (`apps.learning.activity_engine.ActivityEngineService` + `src/features/activities/ActivityEngine.tsx`) powers practical exercises across all 18 modules.

- **Definition Model:** `curriculum.LearningActivity` stores `activity_type`, `title`, `instructions`, `learning_objective`, `input_config`, `expected_response_type`, `validation_rules`, `hints`, and `evaluation_config`.
- **Attempt Persistence:** `learning.StudentActivityAttempt` tracks `attempt_number`, `status` (`not_started`, `in_progress`, `completed`, `needs_revision`), `response_json`, `score`, `passed`, `feedback_json`, and timestamps.

## 2. Supported Activity Types
1. **`multiple_choice`:** Single or multi-select options with deterministic scoring and per-option explanations.
2. **`short_answer`:** Written response with length validation, model guidance, and open-ended acceptance of valid alternative phrasing.
3. **`keyword_classification`:** Classifies keywords into `informational`, `navigational`, `commercial`, or `transactional` intent.
4. **`campaign_planning`:** Configures objective, target audience, channels, and budget allocation with budget-total validation.
5. **`content_creation`:** Captures headline & body/CTA and evaluates against configurable rubric criteria.
6. **`workflow_design`:** Arranges workflow steps (`trigger`, `processing`, `conditions`, `approval`, `output`) and validates structural order.

## 3. Structured 5-Part Feedback
Every evaluation returns:
- `correct_points`: What the student did correctly
- `improvements`: Specific gaps to address
- `why_it_matters`: Business/marketing rationale
- `hint`: Actionable hint
- `next_action`: Recommended next step

## 4. API Endpoints (`/api/v1/learning/modules/{number}/activities/`)
- `GET /` — List activities with latest saved/completed attempt and history (`403` if module locked).
- `PUT /{activity_id}/save/` — Save/resume draft `response_json`.
- `POST /{activity_id}/submit/` — Evaluate and record attempt, score, and 5-part feedback.
- `POST /{activity_id}/retry/` — Start a new attempt while preserving prior attempts.
