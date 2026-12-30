export type BrandSource = "fictional" | "own_idea" | "platform_sample"

export interface PracticeBrandData {
  id?: string
  brand_name: string
  brand_source: BrandSource
  business_type: string
  industry: string
  product_or_service: string
  business_description: string
  target_location: string
  price_range?: string
  target_audience: string
  main_business_objective: string
  website_url: string
  social_media_urls: Record<string, string>
  persona_json?: Record<string, unknown>
  positioning_statement: string
  kpis_json?: unknown[]
  channels_json: string[]
  competitors_json: string[]
  brand_assets_json: string[]
  updated_at?: string
}

export interface SampleBusinessPreset extends PracticeBrandData {
  key: string
}

export interface SubmissionRecord {
  id: string
  module_number: number
  module_title: string
  submission_type: string
  status: "draft" | "submitted" | "needs_revision" | "approved"
  version: number
  payload_json: Record<string, unknown>
  submitted_at: string | null
  updated_at: string
  attachments: {
    id: string
    file_name: string
    file_url: string
    mime_type: string
    file_size_bytes: number
  }[]
  feedback: {
    id: string
    source: string
    feedback_text: string
    created_at: string
  }[]
}

export interface WorkspaceSection {
  key: string
  title: string
  module_number: number
  is_unlocked: boolean
  latest_submission: SubmissionRecord | null
  version_history: SubmissionRecord[]
}
