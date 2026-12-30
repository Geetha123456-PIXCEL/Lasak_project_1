# ASSESSMENT AND MASTERY ENGINE

## 1. Architecture & Models (`apps.assessments`)
- **`Assessment`:** Supports `knowledge_check`, `module_assessment`, `practical`, `scenario_based`, and `project_deliverable` with `max_score` (100), `passing_score` (70), `max_attempts`, `time_limit_minutes`, and `critical_failure_rules`.
- **`AssessmentCriterion`:** Weighted rubric criteria with `is_critical` and `recommended_topic`.
- **`AssessmentQuestion`:** Supports `single_choice`, `multiple_choice`, `true_false`, `short_answer`, and `scenario_based` questions stored in PostgreSQL without exposing answer keys to students.
- **`AssessmentAttempt`, `AssessmentAnswer`, `AssessmentResult`:** Persists every attempt, individual answers, per-question explanations, criterion-level marks, weak criteria, recommended topics, critical failures, and reviewer feedback.

## 2. Module 06 Google Ads Rubric (100 Points)
| Criterion | Weight | Critical |
|---|---:|---|
| Campaign structure | 15 | No |
| Keywords, match types and negatives | 20 | No |
| RSA and message relevance | 15 | No |
| Budget, bidding and estimates | 15 | No |
| Conversion tracking | 10 | Yes |
| Simulated campaign outcome | 10 | No |
| Explanation and optimisation | 15 | No |

## 3. Mastery Rules
- A student passes only when `final_score >= 70` AND `critical_failure == False`.
- Score of `69` fails; score of `70` with no critical failure passes.
- Scoring is computed deterministically on the server (`AssessmentEngineService`); frontend never unlocks modules independently.

## 4. API Endpoints (`/api/v1/assessments/`)
- `GET /modules/{number}/` — Assessment metadata, questions (no answer keys), criteria, and attempt history.
- `POST /modules/{number}/start/` — Start a new attempt (enforces `max_attempts`).
- `POST /modules/{number}/submit/` — Server-side evaluation, scoring, and mastery update.
