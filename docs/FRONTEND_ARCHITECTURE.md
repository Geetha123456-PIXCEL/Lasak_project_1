# FRONTEND ARCHITECTURE — REACT + VITE + TYPESCRIPT

## 1. Architectural Style
The frontend is a **feature-based React + TypeScript SPA** built with **Vite**, **Tailwind CSS**, **shadcn/ui**, **React Router**, and **Recharts**.
- **Strict Separation of Concerns:** UI components render state and dispatch user intents; API clients and custom hooks handle server communication; React Router guards enforce the linear `M01 → M18` experience based on backend progression state.
- **No Client-Side Pass/Unlock Authority:** The frontend *reads* `current_module`, `mastered_modules`, and `assessment_result` from the backend. It never computes pass/fail or unlocks modules locally.

---

## 2. Directory & Feature Structure

```text
src/
├── app/
│   ├── App.tsx                  # Root providers & router mount
│   ├── router.tsx               # Route definitions & LinearProgressionGuard
│   └── store/                   # Global state (Auth, Progression, PracticeBrand)
├── shared/
│   ├── api/                     # Axios/fetch client, JWT refresh interceptor
│   ├── components/ui/           # shadcn/ui primitives (Button, Card, Dialog, Tabs...)
│   ├── components/layout/       # AppShell, TopNav, StepperSidebar
│   ├── hooks/                   # Shared hooks (useDebounce, useAutoSave)
│   └── types/                   # Shared TS interfaces
└── features/                    # 12 Domain Feature Areas
    ├── auth/                    # Registration, Login, Token refresh
    ├── dashboard/               # Linear Student Dashboard (current module CTA)
    ├── curriculum/              # Phase 1-4 roadmap (read-only locked/unlocked view)
    ├── learning-workspace/      # 5-tab module container (Learn → Activity → Submit → Assess → Mastery)
    ├── learning-activities/     # Concept readers, real-world examples, Practice Brand setup
    ├── simulators/              # Reusable SimulatorShell + M02..M17 simulator plugins
    ├── assessments/             # Concept quiz runner & rubric/validator feedback viewer
    ├── submissions/             # Deliverable forms, file/link upload, draft auto-save
    ├── student-progress/        # 18-item Course Completion Checklist & Portfolio Vault
    ├── ai-learning/             # M10 Multi-Model Lab, M11 Prompt Lab, M12-M17 Agent/Security UI
    ├── capstone/                # M18 Capstone Assembler, Demo/Deck uploader, Public Portfolio
    └── administration/          # Instructor review queue, cohort analytics (Recharts), AI quotas
```

---

## 3. The 12 Feature Areas & Responsibilities

| Feature Area | Responsibility | Key Components |
|---|---|---|
| **1. Authentication** | Registration, login, logout, JWT storage/refresh. | `LoginForm`, `RegisterForm`, `ProtectedRoute` |
| **2. Student Dashboard** | Single-focus home showing active module, phase progress, and Practice Brand summary (no module-selection grid). | `ActiveModuleCard`, `PhaseProgressBar`, `BrandSummaryWidget` |
| **3. Curriculum** | Read-only roadmap of Phases 1–4 and Modules 01–18 showing locked/active/mastered states. | `RoadmapStepper`, `ModuleStatusBadge` |
| **4. Learning Workspace** | Orchestrates the 5-step in-module flow (`Learn → Activity → Submit → Assess → Mastery`). | `WorkspaceShell`, `StepTabs`, `UnlockBanner` |
| **5. Learning Activities** | Renders plain-language lessons, real-world examples, AI Agent connections, and M01 Practice Brand wizard. | `LessonReader`, `ExampleAccordion`, `PracticeBrandForm` |
| **6. Simulators** | Hosts the generic `SimulatorShell` and domain-specific simulators (M02 Landing Page, M06 Google Ads, M07 Meta Ads, M09 GA4 with Recharts, etc.). | `SimulatorShell`, `RuleFeedbackPanel`, `MetricsChart` (Recharts) |
| **7. Assessments** | Executes concept quizzes and displays backend-computed rubric/validator results and remediation tips. | `QuizRunner`, `AttemptResultCard`, `MasteryGateStatus` |
| **8. Submissions** | Handles structured deliverable capture, draft auto-save, and submission history. | `DeliverableForm`, `DraftIndicator`, `SubmissionHistory` |
| **9. Student Progress** | Displays the 18-task Course Completion Checklist and archived mastered artifacts. | `CompletionChecklist`, `ArtifactVault` |
| **10. AI Learning** | Provides M10–M17 interactive AI labs (Model Comparison, Prompt Lab, Agent Card, Workflow Canvas, Security Matrix). | `PromptLab`, `ModelCompareView`, `AgentFlowCanvas`, `HitlQueue` |
| **11. Capstone** | Assembles M01–M17 artifacts, captures demo video/presentation, and renders the public portfolio case study. | `CapstoneAssembler`, `PortfolioPreview`, `CaseStudyPublisher` |
| **12. Administration** | Instructor/Admin console for cohort tracking (Recharts), rubric review overrides, and AI quota monitoring. | `CohortAnalytics` (Recharts), `ReviewQueue`, `QuotaTable` |

---

## 4. Component Communication & Data Flow

```mermaid
flowchart LR
    API["API Client (JWT + Refresh)"]
    Store["Global Contexts (Auth / Progression / Brand)"]
    Guard["LinearProgressionGuard"]
    Workspace["LearningWorkspace (Module N)"]
    Sim["SimulatorShell"]
    Assess["AssessmentPanel"]

    API <-->|"Hydrate & Mutate"| Store
    Store -->|"activeModuleId, masteredIds"| Guard
    Guard -->|"Allow Module <= activeModuleId"| Workspace
    Workspace --> Sim
    Workspace --> Assess
    Sim -->|"POST /simulators/sessions/run"| API
    Assess -->|"POST /assessments/attempts"| API
    API -->|"Updated Progression State"| Store
```

### Communication Patterns
1. **Top-Down Props for Workspace:** `LearningWorkspace` fetches the module payload once and passes `lesson`, `activity`, and `practiceBrand` down to child tabs.
2. **Event-Driven Progression Refresh:** Whenever a student submits a deliverable or completes an assessment, the API response (or a targeted `refreshProgression()` call) updates the global `ProgressionContext`, which immediately unlocks the next step or next module in the UI.
3. **Reusable Simulator Contract:** Every simulator implements a common TypeScript interface (`SimulatorPluginProps`: `config`, `initialInput`, `onSaveDraft`, `onRunSimulation`, `latestResult`), allowing `SimulatorShell` to handle loading states, auto-save, validation banners, and Recharts visualizations uniformly.

---

## 5. Global State Management & API Strategy

### Global State (Lightweight & Intentional)
Instead of heavy boilerplate, global state is split into 3 focused React Contexts (backed by server state):
1. **`AuthContext`:** `user`, `role`, `accessToken`, `isAuthenticated`, `login()`, `logout()`.
2. **`ProgressionContext`:** `enrollmentId`, `currentModuleNumber` (`1..18`), `currentStep`, `masteredModules[]`, `refreshProgression()`.
3. **`PracticeBrandContext`:** `brandProfile` (name, industry, persona, positioning, SMART goal, KPIs) so every simulator and prompt lab can auto-inject brand context without refetching.

### API Communication Strategy
- **Centralized HTTP Client (`shared/api/client.ts`):** Attaches `Authorization: Bearer <token>`, handles `401` by silently calling `/api/v1/auth/token/refresh/` once, and queues concurrent requests during refresh.
- **Server-State Caching & Auto-Save:** Custom hooks (`useModuleWorkspace`, `useAutoSaveDraft`) debounce draft writes (e.g., 1.5s) to `/api/v1/submissions/drafts/` so student work is never lost.
- **Route Protection:** `LinearProgressionGuard` inspects `ProgressionContext`:
  - Visiting `/modules/:moduleNumber` where `moduleNumber > currentModuleNumber` redirects to `/modules/{currentModuleNumber}` (no module-selection screen).
  - Visiting `/modules/:moduleNumber` where `moduleNumber < currentModuleNumber` opens in **Review Mode** (read-only artifacts & results).
