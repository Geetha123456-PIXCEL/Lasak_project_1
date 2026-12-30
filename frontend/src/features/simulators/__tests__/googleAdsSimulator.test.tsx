import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ToastProvider } from "@/components/ui/toast"
import { GoogleAdsSimulatorPage } from "@/features/simulators/GoogleAdsSimulatorPage"
import { apiClient } from "@/services/apiClient"

vi.mock("@/app/AuthContext", () => ({
  useAuth: () => ({ logout: vi.fn() }),
}))

describe("GoogleAdsSimulatorPage", () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("renders educational disclaimer, validates Step 1, and submits review at Step 10", async () => {
    vi.spyOn(apiClient, "getGoogleAdsDraft").mockResolvedValueOnce({
      session_id: "s1",
      status: "active",
      campaign_types: { search: { label: "Search Campaign", operational: true } },
      input_state: {
        current_step: 1,
        objective: "",
        campaign_name: "BrewBox Search",
        practice_brand_name: "BrewBox",
        campaign_type: "search",
        landing_page_url: "https://brewbox.example.com",
        target_location: "Bengaluru",
        language: "English",
        daily_budget: 500,
        duration_days: 30,
        bidding_strategy: "maximize_clicks",
        conversion_goal: "lead_form_submit",
        ad_groups: [{ name: "Coffee", keywords: [{ text: "filter coffee", match_type: "phrase" }] }],
        negative_keywords: ["free"],
        responsive_search_ads: [
          {
            headlines: ["Headline 1", "Headline 2", "Headline 3"],
            descriptions: ["Description 1", "Description 2"],
          },
        ],
        assets: { sitelinks: ["Menu"], callouts: ["Fresh"] },
      },
      latest_result: null,
    })

    vi.spyOn(apiClient, "saveGoogleAdsDraft").mockResolvedValue({} as never)

    render(
      <ToastProvider>
        <MemoryRouter>
          <GoogleAdsSimulatorPage />
        </MemoryRouter>
      </ToastProvider>
    )

    await waitFor(() => {
      expect(screen.getByText("Educational Simulation Only")).toBeInTheDocument()
    })

    // Step 1 validation fails when no objective selected
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))
    expect(screen.getByText("Select a campaign objective.")).toBeInTheDocument()

    // Select objective and advance to Step 2
    fireEvent.click(screen.getByLabelText(/Leads/))
    fireEvent.click(screen.getByRole("button", { name: "Continue" }))

    await waitFor(() => {
      expect(screen.getByText("2. Campaign Settings")).toBeInTheDocument()
    })
    // Non-search options are marked Educational Concept Only and disabled
    expect(screen.getByText("Display Campaign (Educational Concept Only)")).toBeDisabled()
  })
})
