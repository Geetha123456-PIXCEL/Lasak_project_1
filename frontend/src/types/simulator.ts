export interface AdKeywordItem {
  text: string
  match_type: "broad" | "phrase" | "exact"
}

export interface AdGroupItem {
  name: string
  keywords: AdKeywordItem[]
}

export interface RsaItem {
  headlines: string[]
  descriptions: string[]
}

export interface GoogleAdsCampaignState {
  current_step: number
  objective: string
  campaign_name: string
  practice_brand_name: string
  campaign_type: string
  landing_page_url: string
  target_location: string
  language: string
  daily_budget: number
  duration_days: number
  bidding_strategy: string
  conversion_goal: string
  ad_groups: AdGroupItem[]
  negative_keywords: string[]
  responsive_search_ads: RsaItem[]
  assets: {
    sitelinks: string[]
    callouts: string[]
  }
}

export interface GoogleAdsSimulationResult {
  run_number: number
  performance_score: number
  passed_rules: boolean
  created_at: string
  output_data: {
    is_simulated: boolean
    disclaimer: string
    summary: {
      campaign_name: string
      objective: string
      bidding_strategy: string
      total_budget: number
      duration_days: number
      ad_groups_count: number
      keywords_count: number
      negative_keywords_count: number
      rsa_count: number
      assets_count: number
    }
    metrics: {
      estimated_impressions: number
      estimated_clicks: number
      estimated_ctr_percent: number
      estimated_avg_cpc: number
      estimated_conversions: number
      estimated_cpa: number
      estimated_cvr_percent: number
      simulated_quality_score: number
    }
  }
}

export interface GoogleAdsDraftResponse {
  session_id: string
  status: string
  campaign_types: Record<string, { label: string; operational: boolean }>
  input_state: GoogleAdsCampaignState
  latest_result: GoogleAdsSimulationResult | null
}
