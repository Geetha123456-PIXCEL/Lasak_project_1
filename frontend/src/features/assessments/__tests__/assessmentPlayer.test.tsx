import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ToastProvider } from "@/components/ui/toast"
import { AssessmentPlayer } from "@/features/assessments/AssessmentPlayer"
import { apiClient } from "@/services/apiClient"
import type { AssessmentDetailPayload } from "@/types/assessment"

function makeDetail(): AssessmentDetailPayload {
  return {
    id: "a1",
    module_number: 1,
    module_title: "Digital Marketing Fundamentals",
    assessment_type: "module_assessment",
    title: "Module 01 Mastery Assessment",
    description: "Test your understanding.",
    instructions: "Answer all questions.",
    max_score: 100,
    passing_score: 70,
    max_attempts: 5,
    remaining_attempts: 5,
    time_limit_minutes: null,
    critical_failure_rules: [],
    questions: [
      {
        id: "q1",
        order_index: 1,
        question_type: "single_choice",
        scenario_text: "",
        question_text: "Which funnel stage comes first?",
        options: ["Awareness", "Conversion"],
        marks: 100,
      },
    ],
    criteria: [],
    attempts: [],
    is_read_only: false,
  }
}

describe("AssessmentPlayer", () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("walks through intro -> question -> review -> confirm -> results", async () => {
    vi.spyOn(apiClient, "getAssessmentDetail")
      .mockResolvedValueOnce(makeDetail())
      .mockResolvedValueOnce({
        ...makeDetail(),
        attempts: [
          {
            attempt_id: "att1",
            attempt_number: 1,
            status: "evaluated",
            started_at: "2026-12-29T10:00:00Z",
            submitted_at: "2026-12-29T10:02:00Z",
            answers: [],
            result: {
              quiz_score: 100,
              criterion_score: 0,
              final_score: 100,
              passed: true,
              critical_failure: false,
              critical_failure_reasons: [],
              criterion_scores: {},
              weak_criteria: [],
              recommended_topics: [],
              feedback_summary: "Passed with 100.0%. All mastery criteria satisfied.",
              reviewer_feedback: "",
              evaluated_at: "2026-12-29T10:02:00Z",
            },
          },
        ],
      })

    vi.spyOn(apiClient, "startAssessmentAttempt").mockResolvedValueOnce({
      attempt_id: "att1",
      attempt_number: 1,
    })
    const submitSpy = vi.spyOn(apiClient, "submitAssessmentAttempt").mockResolvedValueOnce({
      attempt_id: "att1",
      attempt_number: 1,
      status: "evaluated",
      started_at: "2026-12-29T10:00:00Z",
      submitted_at: "2026-12-29T10:02:00Z",
      answers: [
        {
          question_id: "q1",
          question_text: "Which funnel stage comes first?",
          question_type: "single_choice",
          selected_indices: [0],
          text_answer: "",
          marks_awarded: 100,
          max_marks: 100,
          is_correct: true,
          explanation: "Awareness is the first stage.",
        },
      ],
      result: {
        quiz_score: 100,
        criterion_score: 0,
        final_score: 100,
        passed: true,
        critical_failure: false,
        critical_failure_reasons: [],
        criterion_scores: {},
        weak_criteria: [],
        recommended_topics: [],
        feedback_summary: "Passed with 100.0%. All mastery criteria satisfied.",
        reviewer_feedback: "",
        evaluated_at: "2026-12-29T10:02:00Z",
      },
    })

    render(
      <ToastProvider>
        <AssessmentPlayer moduleNumber={1} />
      </ToastProvider>
    )

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Start Assessment" })).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole("button", { name: "Start Assessment" }))
    await waitFor(() => {
      expect(screen.getByText("Which funnel stage comes first?")).toBeInTheDocument()
    })

    fireEvent.click(screen.getByLabelText("Awareness"))
    fireEvent.click(screen.getByRole("button", { name: "Review Answers" }))
    expect(screen.getByText("Review Your Answers")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Submit Assessment" }))
    expect(screen.getByText("Confirm Final Submission")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Submit Now" }))
    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalled()
    })
    expect(screen.getByText(/Passed with 100.0%/)).toBeInTheDocument()
  })
})
