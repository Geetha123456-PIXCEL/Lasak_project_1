export interface UserSummary {
  id: string
  email: string
  first_name: string
  last_name: string
  role: "student" | "instructor" | "admin"
  is_active: boolean
  date_joined: string
}

export interface StudentProfile {
  id: string
  profile_image: string
  learning_preferences: Record<string, unknown>
  profile_info: Record<string, unknown>
  cohort_name: string
  onboarding_completed: boolean
}

export interface AuthTokens {
  access: string
  refresh: string
}

export interface AuthSessionResponse {
  user: UserSummary
  profile: StudentProfile
  tokens: AuthTokens
}

export interface MeResponse {
  user: UserSummary
  profile: StudentProfile
}
