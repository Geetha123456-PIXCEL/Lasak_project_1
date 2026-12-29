import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ToastProvider } from "@/components/ui/toast"
import { DashboardPage } from "@/features/dashboard/DashboardPage"
import { apiClient } from "@/services/apiClient"
import type { DashboardPayload } from "@/types/dashboard"

vi.mock("@/app/AuthContext", () => ({
  useAuth: () => ({
    logout: vi.fn(),
  }),
}))

function makePayload(overrides: Partial<DashboardPayload> = {}): DashboardPayload {
  return {
    student: {
      id: "u1",
      first_name: "Meera",
      last_name: "Joshi",
      full_name: "Meera Joshi",
      email: "meera@example.com",
      profile_image: "",
      role: "student",
    },
    notifications: { unread_count: 0, items: [] },
    course_progress: {
      course_title: "Digital Marketing with AI Agents",
      completion_percentage: 0,
      total_modules: 18,
      completed_modules: 0,
      current_phase_number: 1,
      current_phase_title: "Master Digital Marketing",
      current_module_number: 1,
      current_module_title: "Digital Marketing Fundamentals",
      current_module_description: "Phase 1: Master Digital Marketing",
      current_step: "business_scenario",
      current_step_label: "Business Scenario",
      current_module_completed_steps: 0,
      current_module_total_steps: 10,
    },
    modules: [
      {
        module_number: 1,
        title: "Digital Marketing Fundamentals",
        phase_number: 1,
        phase_title: "Master Digital Marketing",
        status: "in_progress",
        display_label: "In progress",
        is_unlocked: true,
        is_completed: false,
        current_step: "business_scenario",
        completed_steps: [],
        attempt_count: 0,
      },
      {
        module_number: 2,
        title: "Website & Landing Page Marketing",
        phase_number: 1,
        phase_title: "Master Digital Marketing",
        status: "locked",
        display_label: "Locked",
        is_unlocked: false,
        is_completed: false,
        current_step: "business_scenario",
        completed_steps: [],
        attempt_count: 0,
      },
    ],
    statistics: {
      modules_completed: 0,
      learning_steps_completed: 0,
      assessments_attempted: 0,
      average_assessment_score: null,
      learning_streak_days: null,
    },
    recent_activity: [],
    ...overrides,
  }
}

function renderDashboard() {
  return render(
    <ToastProvider>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </ToastProvider>
  )
}

describe("Student DashboardPage", () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("renders empty/no-progress states for a newly registered student", async () => {
    vi.spyOn(apiClient, "getDashboard").mockResolvedValueOnce(makePayload())
    renderDashboard()

    await waitFor(() => {
      expect(screen.getByText("Welcome back, Meera Joshi")).toBeInTheDocument()
    })
    expect(screen.getByText("Ready to begin Module 01")).toBeInTheDocument()
    expect(screen.getByText("No attempts yet")).toBeInTheDocument()
    expect(screen.getByText("No streak yet")).toBeInTheDocument()
    expect(screen.getByText("No recent learning activity")).toBeInTheDocument()
  })

  it("renders completed modules and real statistics", async () => {
    const payload = makePayload({
      statistics: {
        modules_completed: 1,
        learning_steps_completed: 10,
        assessments_attempted: 1,
        average_assessment_score: 90,
        learning_streak_days: 2,
      },
      recent_activity: [
        {
          type: "module_completed",
          title: "Module 01 completed",
          description: "Mastered Digital Marketing Fundamentals",
          timestamp: "2026-12-29T10:00:00Z",
        },
      ],
    })
    payload.modules[0] = {
      ...payload.modules[0],
      status: "mastered",
      display_label: "Completed",
      is_completed: true,
    }
    vi.spyOn(apiClient, "getDashboard").mockResolvedValueOnce(payload)
    renderDashboard()

    await waitFor(() => {
      expect(screen.getByText("90%")).toBeInTheDocument()
    })
    expect(screen.getByText("2d")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Open for Revision" })).toBeInTheDocument()
    expect(screen.getByText("Module 01 completed")).toBeInTheDocument()
  })

  it("renders error state and retries on failure", async () => {
    const spy = vi
      .spyOn(apiClient, "getDashboard")
      .mockRejectedValueOnce(new Error("Network error"))
      .mockResolvedValueOnce(makePayload())

    renderDashboard()

    await waitFor(() => {
      expect(screen.getByText("Unable to load dashboard")).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    await waitFor(() => {
      expect(screen.getByText("Welcome back, Meera Joshi")).toBeInTheDocument()
    })
    expect(spy).toHaveBeenCalledTimes(2)
  })
})
