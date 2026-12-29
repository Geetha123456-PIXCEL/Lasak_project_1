# DATABASE SCHEMA — IMPLEMENTED DJANGO MODELS & ER DIAGRAM

## 1. Core Relational Chain
The implemented PostgreSQL schema (via Django ORM) follows the strict relational hierarchy:

`User → StudentProfile → CourseEnrollment → StudentModuleProgress → StudentLearningStepProgress / ModuleAttempt → AssessmentAttempt → AssessmentResult`

All primary keys use `UUIDField(default=uuid.uuid4, editable=False)` and `AUTH_USER_MODEL = "accounts.User"` is configured prior to initial migrations.

---

## 2. Updated Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    User ||--o| StudentProfile : has
    User ||--o{ Notification : receives
    User ||--o{ AuditLog : performs

    StudentProfile ||--o| PracticeBrand : owns
    StudentProfile ||--o{ Achievement : earns
    StudentProfile ||--o{ CourseEnrollment : enrolls_in
    StudentProfile ||--o{ AIInteraction : triggers

    Course ||--|{ LearningPhase : contains
    LearningPhase ||--|{ Module : contains
    Module ||--|{ LearningUnit : has
    Module ||--|{ Topic : covers
    Module ||--|{ LearningObjective : defines
    Module ||--|{ LearningActivity : includes
    Module ||--|{ Deliverable : requires
    Module ||--o| Assessment : evaluated_by
    Module ||--o| SimulatorConfiguration : configures

    CourseEnrollment ||--|{ StudentModuleProgress : tracks
    CourseEnrollment ||--o| CapstoneSubmission : culminates_in

    StudentModuleProgress ||--|{ StudentLearningStepProgress : tracks
    StudentModuleProgress ||--|{ ModuleAttempt : logs
    StudentModuleProgress ||--|{ AssessmentAttempt : records
    StudentModuleProgress ||--|{ SimulatorSession : runs
    StudentModuleProgress ||--|{ StudentSubmission : submits

    Assessment ||--|{ AssessmentCriterion : defines
    Assessment ||--|{ AssessmentQuestion : contains
    AssessmentAttempt ||--|{ AssessmentAnswer : collects
    AssessmentAttempt ||--o| AssessmentResult : produces

    SimulatorConfiguration ||--|{ SimulatorSession : instantiates
    SimulatorSession ||--|{ SimulatorResult : outputs

    StudentSubmission ||--o{ SubmissionAttachment : attaches
    StudentSubmission ||--o{ SubmissionFeedback : receives
```

---

## 3. Final Database Tables & Relationships (30 Tables)

### Accounts (`apps.accounts`)
- **`accounts_user`**: `id (UUID PK)`, `email (UNIQUE)`, `password`, `first_name`, `last_name`, `role`, `is_active`, `is_staff`, `date_joined`.

### Students (`apps.students`)
- **`students_studentprofile`**: `id (UUID PK)`, `user_id (1:1 -> accounts_user, CASCADE)`, `profile_image`, `learning_preferences (JSONB)`, `profile_info (JSONB)`, `cohort_name`, `onboarding_completed`, `created_at`, `updated_at`.
- **`students_practicebrand`**: `id (UUID PK)`, `student_id (1:1 -> students_studentprofile, CASCADE)`, `brand_name`, `category`, `location`, `price_range`, `persona_json`, `positioning_statement`, `smart_objective`, `kpis_json`, `channels_json`, timestamps.
- **`students_achievement`**: `id (UUID PK)`, `student_id (FK -> students_studentprofile, CASCADE)`, `code`, `title`, `description`, `awarded_at`. Unique `(student, code)`.

### Curriculum (`apps.curriculum`)
- **`curriculum_course`**: `id (UUID PK)`, `slug (UNIQUE)`, `title`, `description`, `is_active`, timestamps.
- **`curriculum_learningphase`**: `id (UUID PK)`, `course_id (FK -> curriculum_course, CASCADE)`, `number`, `title`, `description`, timestamps. Unique `(course, number)`.
- **`curriculum_module`**: `id (UUID PK)`, `phase_id (FK -> curriculum_learningphase, CASCADE)`, `number (1..18)`, `order_index`, `title`, `goal`, `passing_score`, `requires_simulator`, `requires_instructor_review`, timestamps. Unique `(phase, number)` and `(phase, order_index)`.
- **`curriculum_learningunit`**: `id (UUID PK)`, `module_id (FK -> curriculum_module, CASCADE)`, `order_index`, `title`, `unit_type`, `content_markdown`, `real_world_examples`, `ai_agent_connection`, `key_takeaways`, timestamps. Unique `(module, order_index)`.
- **`curriculum_topic`**: `id (UUID PK)`, `module_id (FK -> curriculum_module, CASCADE)`, `order_index`, `title`, `summary`. Unique `(module, order_index)`.
- **`curriculum_learningobjective`**: `id (UUID PK)`, `module_id (FK -> curriculum_module, CASCADE)`, `order_index`, `description`. Unique `(module, order_index)`.
- **`curriculum_learningactivity`**: `id (UUID PK)`, `module_id (FK -> curriculum_module, CASCADE)`, `order_index`, `title`, `scenario`, `steps_json`, `required_tools_json`, timestamps. Unique `(module, order_index)`.
- **`curriculum_deliverable`**: `id (UUID PK)`, `module_id (FK -> curriculum_module, CASCADE)`, `title`, `description`, `deliverable_format`, `schema_json`, `created_at`.

### Progress (`apps.progress`)
- **`progress_courseenrollment`**: `id (UUID PK)`, `student_id (FK -> students_studentprofile, CASCADE)`, `course_id (FK -> curriculum_course, PROTECT)`, `status`, `current_module_number`, `started_at`, `completed_at`. Unique `(student, course)`.
- **`progress_studentmoduleprogress`**: `id (UUID PK)`, `enrollment_id (FK -> progress_courseenrollment, CASCADE)`, `module_id (FK -> curriculum_module, PROTECT)`, `status`, `current_step`, `completed_steps`, `attempt_count`, `started_at`, `completed_at`, `updated_at`. Unique `(enrollment, module)`.
- **`progress_studentlearningstepprogress`**: `id (UUID PK)`, `module_progress_id (FK -> progress_studentmoduleprogress, CASCADE)`, `learning_unit_id (FK, SET_NULL)`, `activity_id (FK, SET_NULL)`, `step_type`, `status`, `started_at`, `completed_at`.
- **`progress_moduleattempt`**: `id (UUID PK)`, `module_progress_id (FK -> progress_studentmoduleprogress, CASCADE)`, `attempt_number`, `status`, `started_at`, `completed_at`. Unique `(module_progress, attempt_number)`.

### Assessments (`apps.assessments`)
- **`assessments_assessment`**: `id (UUID PK)`, `module_id (1:1 -> curriculum_module, CASCADE)`, `title`, `passing_score`, `max_attempts`, `is_active`, timestamps.
- **`assessments_assessmentcriterion`**: `id (UUID PK)`, `assessment_id (FK, CASCADE)`, `code`, `title`, `description`, `weight`, `is_required`. Unique `(assessment, code)`.
- **`assessments_assessmentquestion`**: `id (UUID PK)`, `assessment_id (FK, CASCADE)`, `order_index`, `question_text`, `options_json`, `correct_option_index`, `explanation`. Unique `(assessment, order_index)`.
- **`assessments_assessmentattempt`**: `id (UUID PK)`, `module_progress_id (FK, CASCADE)`, `assessment_id (FK, PROTECT)`, `attempt_number`, `status`, `started_at`, `submitted_at`. Unique `(module_progress, assessment, attempt_number)`.
- **`assessments_assessmentanswer`**: `id (UUID PK)`, `attempt_id (FK, CASCADE)`, `question_id (FK, PROTECT)`, `selected_option_index`, `is_correct`, `answered_at`. Unique `(attempt, question)`.
- **`assessments_assessmentresult`**: `id (UUID PK)`, `attempt_id (1:1 -> assessments_assessmentattempt, CASCADE)`, `quiz_score`, `criterion_score`, `final_score`, `passed`, `criterion_feedback_json`, `ai_advisory_notes`, `feedback_summary`, `reviewed_by_id (FK -> accounts_user, SET_NULL)`, `evaluated_at`.

### Simulators (`apps.simulators`)
- **`simulators_simulatorconfiguration`**: `id (UUID PK)`, `module_id (1:1 -> curriculum_module, CASCADE)`, `simulator_type`, `title`, `rules_json`, `defaults_json`, `is_active`, timestamps.
- **`simulators_simulatorsession`**: `id (UUID PK)`, `module_progress_id (FK, CASCADE)`, `configuration_id (FK, PROTECT)`, `status`, `input_state_json`, `started_at`, `updated_at`.
- **`simulators_simulatorresult`**: `id (UUID PK)`, `session_id (FK, CASCADE)`, `run_number`, `validated_input_json`, `output_data_json`, `validation_errors_json`, `performance_score`, `passed_rules`, `created_at`. Unique `(session, run_number)`.

### Submissions (`apps.submissions`)
- **`submissions_studentsubmission`**: `id (UUID PK)`, `module_progress_id (FK, CASCADE)`, `deliverable_id (FK, SET_NULL)`, `submission_type`, `status`, `payload_json`, `version`, `submitted_at`, timestamps. Unique `(module_progress, version)`.
- **`submissions_submissionattachment`**: `id (UUID PK)`, `submission_id (FK, CASCADE)`, `file_name`, `file_url`, `mime_type`, `file_size_bytes`, `uploaded_at`.
- **`submissions_submissionfeedback`**: `id (UUID PK)`, `submission_id (FK, CASCADE)`, `author_id (FK -> accounts_user, SET_NULL)`, `source`, `feedback_text`, `criterion_scores_json`, `created_at`.
- **`submissions_capstonesubmission`**: `id (UUID PK)`, `enrollment_id (1:1 -> progress_courseenrollment, CASCADE)`, `assembled_dossier_json`, `demo_video_url`, `presentation_deck_url`, `portfolio_slug (UNIQUE)`, `is_published`, `status`, `submitted_at`, timestamps.

### AI, Notifications & Administration (`apps.ai_services`, `apps.notifications`, `apps.administration`)
- **`ai_services_aiinteraction`**: `id (UUID PK)`, `student_id (FK -> students_studentprofile, CASCADE)`, `module_id (FK -> curriculum_module, SET_NULL)`, `provider`, `model_name`, `feature_context`, `prompt_text`, `response_text`, `tokens_in`, `tokens_out`, `estimated_cost_usd`, `created_at`.
- **`notifications_notification`**: `id (UUID PK)`, `user_id (FK -> accounts_user, CASCADE)`, `title`, `message`, `notification_type`, `is_read`, `metadata_json`, `created_at`.
- **`administration_auditlog`**: `id (UUID PK)`, `actor_id (FK -> accounts_user, SET_NULL)`, `action`, `target_model`, `target_id`, `details_json`, `ip_address`, `created_at`.
