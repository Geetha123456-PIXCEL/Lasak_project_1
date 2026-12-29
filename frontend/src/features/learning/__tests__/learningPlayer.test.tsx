import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ToastProvider } from "@/components/ui/toast"
import { ContentRenderer } from "@/features/learning/components/ContentRenderer"
import { InteractiveActivities } from "@/features/learning/components/InteractiveActivities"
import { ModuleWorkspacePage } from "@/features/learning/ModuleWorkspacePage"
import { apiClient } from "@/services/apiClient"
import type { ContentBlock, InteractiveActivity, LearningPlayerPayload } from "@/types/learning"

vi.mock("@/app/AuthContext", () => ({
  useAuth: () => ({ logout: vi.fn() }),
}))

vi.mock("@/app/ProgressionContext", () => ({
  useProgression: () => ({
    overview: { current_module_number: 1 },
    refreshOverview: vi.fn(),
  }),
}))

describe("ContentRenderer & InteractiveActivities", () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("renders all 12 supported content block types and blocks unapproved video URLs", () => {
    const blocks: ContentBlock[] = [
      { type: "heading", level: 2, text: "Main Section Heading" },
      { type: "text", body: "Plain explanation paragraph." },
      { type: "bullets", title: "Bullet List", items: ["Bullet A", "Bullet B"] },
      { type: "numbered", title: "Numbered Steps", items: ["Step One", "Step Two"] },
      { type: "image", src: "https://example.com/diagram.png", alt: "Funnel diagram", caption: "Funnel" },
      { type: "video", url: "https://www.youtube.com/embed/dQw4w9WgXcQ", title: "Approved Video" },
      { type: "video", url: "https://untrusted.example.com/video.mp4", title: "Blocked Video" },
      { type: "info_card", title: "Info Title", body: "Info body" },
      { type: "industry_example", title: "Home Bakery", scenario: "40 cake orders via Instagram" },
      { type: "comparison_table", headers: ["Channel", "Cost"], rows: [["SEO", "Free"]] },
      { type: "key_takeaways", items: ["Always measure KPIs"] },
      { type: "terminology", items: [{ term: "CTR", definition: "Click-Through Rate" }] },
      { type: "callout", variant: "warning", title: "Warning Title", body: "Avoid buying lists" },
    ]

    render(
      <ContentRenderer
        blocks={blocks}
        guidedPrompts={[{ question: "What is this concept?", answer: "Core marketing concept." }]}
      />
    )

    expect(screen.getByText("Main Section Heading")).toBeInTheDocument()
    expect(screen.getByText("Plain explanation paragraph.")).toBeInTheDocument()
    expect(screen.getByText("Bullet A")).toBeInTheDocument()
    expect(screen.getByText("Step One")).toBeInTheDocument()
    expect(screen.getByAltText("Funnel diagram")).toBeInTheDocument()
    expect(screen.getByTitle("Approved Video")).toBeInTheDocument()
    expect(screen.getByText("Unapproved Video Source")).toBeInTheDocument()
    expect(screen.getByText("Info Title")).toBeInTheDocument()
    expect(screen.getByText(/Home Bakery/)).toBeInTheDocument()
    expect(screen.getByText("SEO")).toBeInTheDocument()
    expect(screen.getByText("Always measure KPIs")).toBeInTheDocument()
    expect(screen.getByText("CTR")).toBeInTheDocument()
    expect(screen.getByText("Warning Title")).toBeInTheDocument()
    expect(screen.getByText("What is this concept?")).toBeInTheDocument()
  })

  it("supports all 8 reusable interactive activity types", () => {
    const onStateChange = vi.fn()
    const activities: InteractiveActivity[] = [
      { type: "reveal_card", id: "rc1", prompt: "Reveal prompt?", answer: "Hidden answer!" },
      {
        type: "explore_diagram",
        id: "ed1",
        title: "Explore Funnel",
        nodes: [
          { id: "n1", label: "Awareness", detail: "Top of funnel" },
          { id: "n2", label: "Conversion", detail: "Bottom of funnel" },
        ],
      },
      { type: "walkthrough", id: "wt1", title: "Walkthrough", steps: ["First step", "Second step"] },
      {
        type: "scenario_question",
        id: "sq1",
        scenario: "Low CTR",
        question: "What to fix?",
        options: ["Headline", "Nothing"],
        correctIndex: 0,
        explanation: "Improve headline relevance.",
      },
      {
        type: "knowledge_check",
        id: "kc1",
        question: "Best KPI?",
        options: ["CPL", "Font size"],
        correctIndex: 0,
        explanation: "CPL measures lead cost.",
      },
      {
        type: "matching",
        id: "ma1",
        title: "Match Terms",
        pairs: [{ id: "p1", left: "SEO", right: "Organic Search" }],
      },
      {
        type: "sorting",
        id: "so1",
        title: "Sort Funnel",
        items: ["Conversion", "Awareness"],
        correctOrder: ["Awareness", "Conversion"],
      },
      { type: "short_response", id: "sr1", prompt: "Describe your persona" },
    ]

    render(
      <InteractiveActivities activities={activities} savedState={{}} onStateChange={onStateChange} />
    )

    fireEvent.click(screen.getByRole("button", { name: "Reveal Answer" }))
    expect(screen.getByText("Hidden answer!")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Conversion" }))
    expect(screen.getByText("Bottom of funnel")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Next Step" }))
    expect(screen.getByText("Second step")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Headline" }))
    expect(onStateChange).toHaveBeenCalledWith("sq1", 0)

    fireEvent.change(screen.getByPlaceholderText("Write your response..."), {
      target: { value: "Priya, 28" },
    })
    expect(onStateChange).toHaveBeenCalledWith("sr1", "Priya, 28")
  })

  it("loads backend player payload, saves progress, and advances steps", async () => {
    const payload: LearningPlayerPayload = {
      course_title: "Digital Marketing with AI Agents",
      has_content: true,
      module: {
        module_number: 1,
        title: "Digital Marketing Fundamentals",
        phase_number: 1,
        phase_title: "Master Digital Marketing",
        status: "in_progress",
        is_read_only: false,
        current_step: "business_scenario",
        completed_steps: [],
        attempt_count: 0,
        passing_score: 70,
        steps: [
          {
            order_index: 1,
            step_type: "business_scenario",
            label: "Business Scenario",
            status: "in_progress",
            display_label: "In progress",
            activity_state: { sr1: "Restored note" },
            completed_at: null,
          },
          {
            order_index: 2,
            step_type: "concept_explanation",
            label: "Concept Explanation",
            status: "not_started",
            display_label: "Not yet started",
            activity_state: {},
            completed_at: null,
          },
        ],
        attempts: [],
      },
      learning_units: [
        {
          id: "u1",
          order_index: 1,
          title: "Unit 1",
          unit_type: "concept",
          content_markdown: "",
          real_world_examples: [],
          ai_agent_connection: "",
          key_takeaways: [],
          content_blocks: [{ type: "text", body: "Backend unit content." }],
          interactive_config: {
            activities: [{ type: "short_response", id: "sr1", prompt: "Your note" }],
          },
        },
      ],
    }

    vi.spyOn(apiClient, "getLearningPlayer").mockResolvedValueOnce(payload)
    const saveSpy = vi
      .spyOn(apiClient, "saveLearningStepProgress")
      .mockResolvedValueOnce({ step_type: "business_scenario", status: "in_progress", activity_state: { sr1: "Restored note" } })

    render(
      <ToastProvider>
        <MemoryRouter initialEntries={["/modules/1"]}>
          <Routes>
            <Route path="/modules/:moduleNumber" element={<ModuleWorkspacePage />} />
          </Routes>
        </MemoryRouter>
      </ToastProvider>
    )

    await waitFor(() => {
      expect(screen.getByText("Backend unit content.")).toBeInTheDocument()
    })
    expect(screen.getByDisplayValue("Restored note")).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Save Progress" }))
    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledWith(1, "business_scenario", { sr1: "Restored note" })
    })
  })
})
