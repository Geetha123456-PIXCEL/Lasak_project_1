import type { ModuleSummary } from "./progress"

export interface DashboardNotificationItem {
  id: string
  title: string
  message: string
  is_read: boolean
  created_at: string
}

export interface DashboardActivityItem {
  type: "module_started" | "step_completed" | "activity_submitted" | "assessment_completed" | "module_completed"
  title: string
  description: string
  timestamp: string
}

export interface DashboardPayload {
  student: {
    id: string
    first_name: string
    last_name: string
    full_name: string
    email: string
    profile_image: string
    role: string
  }
  notifications: {
    unread_count: number
    items: DashboardNotificationItem[]
  }
  course_progress: {
    course_title: string
    completion_percentage: number
    total_modules: number
    completed_modules: number
    current_phase_number: number
    current_phase_title: string
    current_module_number: number
    current_module_title: string
    current_module_description: string
    current_step: string
    current_step_label: string
    current_module_completed_steps: number
    current_module_total_steps: number
  }
  modules: ModuleSummary[]
  statistics: {
    modules_completed: number
    learning_steps_completed: number
    assessments_attempted: number
    average_assessment_score: number | null
    learning_streak_days: number | null
  }
  recent_activity: DashboardActivityItem[]
}
