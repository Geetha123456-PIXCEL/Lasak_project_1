# PROGRESSION DESIGN — SERVER-AUTHORITATIVE ENGINE

## 1. Core Principle
**The backend is the sole authority for student progression.**  
The React frontend never computes whether a student passed, completed a module, or unlocked the next module. It only renders the state returned by `progress.ProgressionService`.

---

## 2. Backend Decision Rules

### 2.1 Which Module Is Currently Available?
- On enrollment, `CourseEnrollment.current_module_number = 1`.
- `ModuleProgress` rows are pre-initialized (or lazily created) for Modules `01..18`:
  - Module `01`: `status = unlocked`
  - Modules `02..18`: `status = locked`
- A module `N` is accessible if `ModuleProgress(enrollment, N).status in ("unlocked", "in_progress", "submitted", "mastered")`.
- Any request to `N > enrollment.current_module_number` is rejected with `403 Forbidden (MODULE_LOCKED)`.

### 2.2 Which Lesson / Step Is Next?
Inside an active module, `ModuleProgress.current_step` advances strictly in order:
`learn → activity → submit → assess → mastery`
- `LearningStepProgress` tracks each lesson and activity item within the module.
- `ProgressionService.get_next_step(module_progress)` returns the first `LearningStepProgress` where `status != "completed"`.

### 2.3 Whether an Assessment Is Passed
`assessments.EvaluationService.grade_attempt()` computes pass/fail deterministically:
1. **Concept Quiz Score** ≥ `Module.passing_score` (e.g., 70%).
2. **Deliverable & Simulator Validation:** If `Module.requires_simulator` is true, the student must have at least one `SimulatorOutput` with `passed_rules = True` attached to the active session. Deterministic validators (e.g., char limits, word counts, ROI/ROAS math, required fields) must pass.
3. **Instructor Gate (if `Module.requires_instructor_review` is true, e.g., Module 18 Capstone):** Marks result as `pending_review` until an instructor approves via `administration`.
4. Only when all required checks pass is `AssessmentResult.passed = True` persisted.

### 2.4 Whether a Module Is Completed & Next Module Unlocks
Inside a single `@transaction.atomic` block:
1. `ModuleProgress(N).status` transitions to `"mastered"` and `mastered_at` is timestamped.
2. If `N < 18`:
   - `ModuleProgress(N + 1).status` transitions from `"locked"` to `"unlocked"`.
   - `CourseEnrollment.current_module_number` increments to `N + 1`.
3. If `N == 18`:
   - `CourseEnrollment.status` transitions to `"completed"` and `completed_at` is timestamped.

### 2.5 Revisiting Previous Modules
- Any module with `status == "mastered"` (`N < current_module_number`) remains **revisitable in Read-Only / Review Mode**:
  - Students can review lessons, view their submitted deliverables, inspect past `SimulatorOutput` runs, and view `AssessmentResult` feedback.
  - Revisiting a mastered module never resets `current_module_number` or locks already-unlocked modules.

---

## 3. Progression State Machine & Sequence Diagram

```mermaid
stateDiagram-v2
    [*] --> Locked
    Locked --> Unlocked : Prior module mastered
    Unlocked --> InProgress : Student opens module
    InProgress --> Submitted : Deliverable & simulator checks submitted
    Submitted --> Mastered : AssessmentResult.passed == true
    Submitted --> InProgress : Failed assessment (remediation)
    Mastered --> [*]
```

```mermaid
sequenceDiagram
    participant FE as Frontend SPA
    participant API as DRF Assessments View
    participant Eval as EvaluationService
    participant Prog as ProgressionService
    participant DB as PostgreSQL

    FE->>API: POST /assessments/modules/2/attempt/
    API->>Eval: grade_attempt(student, module=2, answers)
    Eval->>DB: Verify SimulatorOutput.passed_rules & Quiz Score
    alt All Mastery Checks Pass
        Eval->>DB: Save AssessmentResult(passed=True)
        Eval->>Prog: complete_module_and_unlock_next(enrollment, 2)
        Prog->>DB: Set M02=mastered, M03=unlocked, current_module=3
        API-->>FE: 200 OK {passed: true, unlocked_module: 3}
    else Checks Fail
        Eval->>DB: Save AssessmentResult(passed=False, feedback)
        API-->>FE: 200 OK {passed: false, remediation: [...]}
    end
```
