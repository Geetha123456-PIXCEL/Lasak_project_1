# STUDENT DASHBOARD

## 1. Unified Backend Endpoint
- **Endpoint:** `GET /api/v1/students/dashboard/` (`apps.students.views.StudentDashboardView`)
- **Service:** `apps.students.services.DashboardService.get_dashboard_data(user)`
- Aggregates all dashboard sections in a single request to avoid N+1/per-card API calls:
  - `student`: Name, email, profile image, role.
  - `notifications`: Unread count and latest 5 notifications.
  - `course_progress`: Course title, completion %, total/completed modules, current phase/module/step, step progress.
  - `modules`: Ordered list of all 18 modules across 4 phases with real lock/completion statuses.
  - `statistics`: Real DB counts (`modules_completed`, `learning_steps_completed`, `assessments_attempted`), `average_assessment_score` (`null` if no attempts), and `learning_streak_days` (`null` if no completed activity dates).
  - `recent_activity`: Up to 10 real timestamped events (`module_started`, `step_completed`, `activity_submitted`, `assessment_completed`, `module_completed`).

## 2. Frontend Dashboard (`src/features/dashboard/DashboardPage.tsx`)
- **Header:** Student welcome, course title, notifications dropdown, profile/logout dropdown.
- **Continue Learning & Course Progress:** Prominent card showing current phase, module, step, step progress bar, and direct `Continue Learning` button to `/modules/:currentModuleNumber`.
- **Learning Statistics:** Displays actual counts or explicit empty states (`"No attempts yet"`, `"No streak yet"`) instead of fabricated numbers.
- **4-Phase Learning Roadmap:** Displays all 18 modules in fixed order; completed modules open for revision, active module opens to continue, locked modules remain inaccessible.
- **Loading & Error Handling:** Full skeleton loader, no-progress onboarding alert for new students, empty-state activity card, and `ErrorState` with a `Retry` button.
