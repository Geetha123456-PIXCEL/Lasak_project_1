import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ToastProvider } from "@/components/ui/toast"
import { PracticeBrandPage } from "@/features/brand/PracticeBrandPage"
import { ProjectWorkspacePage } from "@/features/submissions/ProjectWorkspacePage"
import { apiClient } from "@/services/apiClient"

vi.mock("@/app/AuthContext", () => ({
  useAuth: () => ({ logout: vi.fn() }),
}))

describe("PracticeBrandPage & ProjectWorkspacePage", () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it("loads sample preset and saves Practice Brand", async () => {
    vi.spyOn(apiClient, "getPracticeBrand").mockResolvedValueOnce({ practice_brand: null })
    vi.spyOn(apiClient, "getBrandSamples").mockResolvedValueOnce({
      samples: [
        {
          key: "brewbox_cafe",
          brand_name: "BrewBox Filter Cafe",
          brand_source: "platform_sample",
          business_type: "Local B2C Cafe",
          industry: "Food & Beverage",
          product_or_service: "Filter coffee",
          business_description: "Specialty cafe",
          target_location: "Bengaluru",
          target_audience: "Developers",
          main_business_objective: "150 orders",
          website_url: "",
          social_media_urls: {},
          positioning_statement: "Quiet corner",
          channels_json: ["Instagram"],
          competitors_json: [],
          brand_assets_json: [],
        },
      ],
    })
    const saveSpy = vi.spyOn(apiClient, "savePracticeBrand").mockResolvedValueOnce({
      practice_brand: {
        brand_name: "BrewBox Filter Cafe",
        brand_source: "platform_sample",
        business_type: "Local B2C Cafe",
        industry: "Food & Beverage",
        product_or_service: "Filter coffee",
        business_description: "Specialty cafe",
        target_location: "Bengaluru",
        target_audience: "Developers",
        main_business_objective: "150 orders",
        website_url: "",
        social_media_urls: {},
        positioning_statement: "Quiet corner",
        channels_json: ["Instagram"],
        competitors_json: [],
        brand_assets_json: [],
      },
    })

    render(
      <ToastProvider>
        <MemoryRouter>
          <PracticeBrandPage />
        </MemoryRouter>
      </ToastProvider>
    )

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "BrewBox Filter Cafe" })).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole("button", { name: "BrewBox Filter Cafe" }))
    fireEvent.click(screen.getByRole("button", { name: "Save Practice Brand" }))

    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalled()
    })
  })

  it("reuses Practice Brand context and submits workspace deliverable", async () => {
    vi.spyOn(apiClient, "getProjectWorkspace").mockResolvedValue({
      sections: [
        {
          key: "marketing_strategy",
          title: "Marketing Strategy",
          module_number: 1,
          is_unlocked: true,
          latest_submission: null,
          version_history: [],
        },
      ],
    })
    vi.spyOn(apiClient, "getPracticeBrand").mockResolvedValue({
      practice_brand: {
        brand_name: "BrewBox Filter Cafe",
        brand_source: "fictional",
        business_type: "Cafe",
        industry: "Food",
        product_or_service: "Coffee",
        business_description: "Specialty coffee",
        target_location: "Bengaluru",
        target_audience: "Remote workers",
        main_business_objective: "150 orders",
        website_url: "",
        social_media_urls: {},
        positioning_statement: "",
        channels_json: [],
        competitors_json: [],
        brand_assets_json: [],
      },
    })
    const submitSpy = vi.spyOn(apiClient, "submitDeliverable").mockResolvedValueOnce({
      id: "sub1",
      module_number: 1,
      module_title: "Digital Marketing Fundamentals",
      submission_type: "marketing_strategy",
      status: "submitted",
      version: 1,
      payload_json: { notes: "Brand: BrewBox Filter Cafe" },
      submitted_at: "2026-12-29T10:00:00Z",
      updated_at: "2026-12-29T10:00:00Z",
      attachments: [],
      feedback: [],
    })

    render(
      <ToastProvider>
        <MemoryRouter>
          <ProjectWorkspacePage />
        </MemoryRouter>
      </ToastProvider>
    )

    await waitFor(() => {
      expect(screen.getByText("Marketing Strategy")).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole("button", { name: "Reuse Brand Context" }))
    fireEvent.click(screen.getByRole("button", { name: "Submit Deliverable" }))

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalled()
    })
  })
})
