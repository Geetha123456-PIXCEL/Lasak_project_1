import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ToastProvider } from "@/components/ui/toast"
import { ActivityEngine } from "@/features/activities/ActivityEngine"
import { apiClient } from "@/services/apiClient"
import type { LearningActivityItem } from "@/types/activity"

function makeActivities(): LearningActivityItem[] {
  return [
    {
      id: "act-mcq",
      order_index: 1,
      activity_type: "multiple_choice",
      title: "Funnel MCQ",
      instructions: "Pick the conversion stage.",
      learning_objective: "Identify funnel stages",
      expected_response_type: "json",
      input_config: { options: ["Awareness", "Conversion"], allow_multiple: false },
      validation_rules: {},
      hints: ["Purchase happens at Conversion."],
      latest_attempt: null,
      attempt_history: [],
    },
    {
      id: "act-short",
      order_index: 2,
      activity_type: "short_answer",
      title: "Positioning Statement",
      instructions: "Write one sentence.",
      learning_objective: "Craft positioning",
      expected_response_type: "json",
      input_config: {},
      validation_rules: { min_length: 10 },
      hints: [],
      latest_attempt: {
        attempt_id: "att-1",
        attempt_number: 1,
        status: "in_progress",
        response_json: { text: "Saved positioning draft" },
        score: null,
        passed: false,
        feedback_json: {},
        started_at: "2026-12-29T10:00:00Z",
        completed_at: null,
      },
      attempt_history: [],
    },
    {
      id: "act-kw",
      order_index: 3,
      activity_type: "keyword_classification",
      title: "Keyword Intent",
      instructions: "Classify intent.",
      learning_objective: "SEO intent",
      expected_response_type: "json",
      input_config: { keywords: ["what is seo"] },
      validation_rules: {},
      hints: [],
      latest_attempt: null,
      attempt_history: [],
    },
    {
      id: "act-camp",
      order_index: 4,
      activity_type: "campaign_planning",
      title: "Campaign Plan",
      instructions: "Plan channels & budget.",
      learning_objective: "Channel alignment",
      expected_response_type: "json",
      input_config: { channels: ["Google Search", "Instagram"] },
      validation_rules: {},
      hints: [],
      latest_attempt: null,
      attempt_history: [],
    },
    {
      id: "act-content",
      order_index: 5,
      activity_type: "content_creation",
      title: "Ad Copy",
      instructions: "Write headline & body.",
      learning_objective: "Copywriting",
      expected_response_type: "json",
      input_config: {},
      validation_rules: {},
      hints: [],
      latest_attempt: null,
      attempt_history: [],
    },
    {
      id: "act-wf",
      order_index: 6,
      activity_type: "workflow_design",
      title: "Agent Workflow",
      instructions: "Arrange workflow steps.",
      learning_objective: "Agent architecture",
      expected_response_type: "json",
      input_config: {},
      validation_rules: {},
      hints: [],
      latest_attempt: null,
      attempt_history: [],
    },
  ]
}

describe("Reusable ActivityEngine", () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("renders all 6 activity types, restores saved draft, and submits for 5-part feedback", async () => {
    vi.spyOn(apiClient, "getModuleActivities").mockResolvedValueOnce({
      activities: makeActivities(),
    })
    const submitSpy = vi.spyOn(apiClient, "submitActivity").mockResolvedValueOnce({
      attempt_id: "att-mcq-1",
      attempt_number: 1,
      status: "completed",
      response_json: { selected_indices: [1] },
      score: 100,
      passed: true,
      feedback_json: {
        correct_points: ["Selected 'Conversion': Buying happens here."],
        improvements: [],
        why_it_matters: "Funnel alignment improves conversion rate.",
        hint: "Purchase happens at Conversion.",
        next_action: "Continue to the next step.",
      },
      started_at: "2026-12-29T10:00:00Z",
      completed_at: "2026-12-29T10:01:00Z",
    })

    render(
      <ToastProvider>
        <ActivityEngine moduleNumber={1} />
      </ToastProvider>
    )

    await waitFor(() => {
      expect(screen.getByText("Funnel MCQ")).toBeInTheDocument()
    })

    // All 6 titles rendered
    expect(screen.getByText("Positioning Statement")).toBeInTheDocument()
    expect(screen.getByText("Keyword Intent")).toBeInTheDocument()
    expect(screen.getByText("Campaign Plan")).toBeInTheDocument()
    expect(screen.getByText("Ad Copy")).toBeInTheDocument()
    expect(screen.getByText("Agent Workflow")).toBeInTheDocument()

    // Saved draft restored
    expect(screen.getByDisplayValue("Saved positioning draft")).toBeInTheDocument()

    // Toggle hint
    fireEvent.click(screen.getByRole("button", { name: "Show Hint" }))
    expect(screen.getByText("Purchase happens at Conversion.")).toBeInTheDocument()

    // Select MCQ option and submit
    fireEvent.click(screen.getByLabelText("Conversion"))
    fireEvent.click(screen.getAllByRole("button", { name: "Submit Activity" })[0])

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith(1, "act-mcq", { selected_indices: [1] })
    })
    expect(screen.getByText("What you did correctly:")).toBeInTheDocument()
    expect(screen.getByText(/Funnel alignment improves conversion rate/)).toBeInTheDocument()
  })
})
