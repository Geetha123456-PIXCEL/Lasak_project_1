export type QuestionType =
  | "single_choice"
  | "multiple_choice"
  | "true_false"
  | "short_answer"
  | "scenario_based"

export interface AssessmentQuestionItem {
  id: string
  order_index: number
  question_type: QuestionType
  scenario_text: string
  question_text: string
  options: string[]
  marks: number
}

export interface AssessmentCriterionItem {
  code: string
  title: string
  description: string
  weight: number
  is_required: boolean
  is_critical: boolean
  recommended_topic: string
}

export interface EvaluatedAnswerItem {
  question_id: string
  question_text: string
  question_type: QuestionType
  selected_indices: number[]
  text_answer: string
  marks_awarded: number
  max_marks: number
  is_correct: boolean
  explanation: string
}

export interface CriterionResultItem {
  title: string
  weight: number
  score: number
  deduction_reason: string
}

export interface AssessmentAttemptRecord {
  attempt_id: string
  attempt_number: number
  status: string
  started_at: string
  submitted_at: string | null
  answers: EvaluatedAnswerItem[]
  result: {
    quiz_score: number
    criterion_score: number
    final_score: number
    passed: boolean
    critical_failure: boolean
    critical_failure_reasons: string[]
    criterion_scores: Record<string, CriterionResultItem>
    weak_criteria: string[]
    recommended_topics: string[]
    feedback_summary: string
    reviewer_feedback: string
    evaluated_at: string
  } | null
}

export interface AssessmentDetailPayload {
  id: string
  module_number: number
  module_title: string
  assessment_type: string
  title: string
  description: string
  instructions: string
  max_score: number
  passing_score: number
  max_attempts: number | null
  remaining_attempts: number | null
  time_limit_minutes: number | null
  critical_failure_rules: { code: string; label: string }[]
  questions: AssessmentQuestionItem[]
  criteria: AssessmentCriterionItem[]
  attempts: AssessmentAttemptRecord[]
  is_read_only: boolean
}
