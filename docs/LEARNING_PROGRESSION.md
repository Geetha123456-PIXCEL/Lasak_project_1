# SEQUENTIAL LEARNING & PROGRESSION ENGINE

## 1. Fixed Sequence & Zero-Skipping Policy
- Students progress strictly through **Modules 01 → 18** across **4 Phases**.
- There is no module-selection dropdown or skip-ahead mechanism.
- Backend `ProgressionService` is the single source of truth; frontend `LinearProgressionGuard` mirrors server state by redirecting any URL `moduleNumber > current_module_number` back to the active module.

## 2. First-Time Student Initialization
On student registration (`AuthService.register_student`):
1. `StudentProfile` is created.
2. `CurriculumStructureService.ensure_default_course()` ensures the 4 Phases and 18 Modules exist.
3. `CourseEnrollment` is created with `current_module_number = 1`.
4. `StudentModuleProgress` rows are initialized for Modules 01–18 (Module 01 = `in_progress`, Modules 02–18 = `locked`).
5. `StudentLearningStepProgress` is initialized for Module 01's 10 steps (`business_scenario` = `in_progress`).

## 3. 10-Step Learning Sequence
Every module follows 10 ordered steps:
1. `business_scenario` — Business Scenario
2. `concept_explanation` — Concept Explanation
3. `interactive_tool_tour` — Interactive Tool Tour
4. `guided_practice` — Guided Practice
5. `independent_challenge` — Independent Challenge
6. `deliverable_submission` — Deliverable Submission
7. `simulated_results` — Simulated Results
8. `assessment_feedback` — Assessment and Feedback
9. `mastery_check` — Mastery Check
10. `module_completion` — Module Completion

Steps must be completed in order. Leaving midway preserves `completed_steps`, `current_step`, and `activity_state`.

## 4. Mastery & Retry Rules
- Minimum passing score: **70%**.
- **Critical Failure Rule:** `critical_failure = True` blocks mastery regardless of raw score.
- Retries create new `AssessmentAttempt` and `ModuleAttempt` records without erasing prior attempts.
- Completed (`mastered`) modules remain accessible in **Revision Mode** (`is_read_only = True`).

## 5. Progression API Endpoints (`/api/v1/progress/`)
- `GET /overview/` — Course progress, current phase/module/step, and all 18 module statuses.
- `GET /current-module/` — Active module detail and 10 steps.
- `GET /unlocked-modules/` — Unlocked/completed modules.
- `GET /modules/{number}/` — Module detail (`403` if locked).
- `GET /modules/{number}/current-step/` — Current step in module.
- `POST /modules/{number}/steps/{step_type}/complete/` — Complete step sequentially.
- `POST /modules/{number}/assessments/start/` — Start attempt.
- `POST /modules/{number}/assessments/submit/` — Submit & evaluate attempt.
- `GET /modules/{number}/assessments/attempts/` — Historical attempts.
- `POST /modules/{number}/assessments/retry/` — Start retry attempt.
- `POST /modules/{number}/complete/` — Finalize module & unlock `number + 1`.
