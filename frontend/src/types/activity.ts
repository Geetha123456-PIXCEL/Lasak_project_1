export type ActivityType =
  | "multiple_choice"
  | "short_answer"
  | "keyword_classification"
  | "campaign_planning"
  | "content_creation"
  | "workflow_design"

export interface ActivityFeedback {
  correct_points: string[]
  improvements: string[]
  why_it_matters: string
  hint: string
  next_action: string
}

export interface ActivityAttempt {
  attempt_id: string
  attempt_number: number
  status: "not_started" | "in_progress" | "completed" | "needs_revision"
  response_json: Record<string, unknown>
  score: number | null
  passed: boolean
  feedback_json: Partial<ActivityFeedback>
  started_at: string
  completed_at: string | null
}

export interface LearningActivityItem {
  id: string
  order_index: number
  activity_type: ActivityType
  title: string
  instructions: string
  learning_objective: string
  expected_response_type: string
  input_config: Record<string, unknown>
  validation_rules: Record<string, unknown>
  hints: string[]
  latest_attempt: ActivityAttempt | null
  attempt_history: ActivityAttempt[]
}
