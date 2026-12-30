import type { ActivityAttempt, LearningActivityItem } from "@/types/activity"
import type { AssessmentAttemptRecord, AssessmentDetailPayload } from "@/types/assessment"
import type { AuthSessionResponse, MeResponse } from "@/types/auth"
import type {
  PracticeBrandData,
  SampleBusinessPreset,
  SubmissionRecord,
  WorkspaceSection,
} from "@/types/brand"
import type {
  GoogleAdsCampaignState,
  GoogleAdsDraftResponse,
  GoogleAdsSimulationResult,
} from "@/types/simulator"
import type { DashboardPayload } from "@/types/dashboard"
import type { LearningPlayerPayload } from "@/types/learning"
import type {
  AssessmentSubmitResponse,
  ModuleDetail,
  ProgressOverview,
} from "@/types/progress"

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://127.0.0.1:8000/api/v1"

const ACCESS_KEY = "dmap_access_token"
const REFRESH_KEY = "dmap_refresh_token"

export interface HealthResponse {
  status: string
  service: string
  database: string
}

export class ApiError extends Error {
  status: number
  data: Record<string, unknown>

  constructor(message: string, status: number, data: Record<string, unknown> = {}) {
    super(message)
    this.status = status
    this.data = data
  }
}

export const tokenStorage = {
  getAccess: () => localStorage.getItem(ACCESS_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  setTokens: (access: string, refresh: string) => {
    localStorage.setItem(ACCESS_KEY, access)
    localStorage.setItem(REFRESH_KEY, refresh)
  },
  clear: () => {
    localStorage.removeItem(ACCESS_KEY)
    localStorage.removeItem(REFRESH_KEY)
  },
}

let onAuthFailureHandler: (() => void) | null = null
export function setOnAuthFailure(handler: () => void) {
  onAuthFailureHandler = handler
}

let refreshPromise: Promise<string | null> | null = null

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise

  const refresh = tokenStorage.getRefresh()
  if (!refresh) return null

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/token/refresh/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      })
      if (!res.ok) return null
      const data = (await res.json()) as { access: string; refresh?: string }
      tokenStorage.setTokens(data.access, data.refresh ?? refresh)
      return data.access
    } catch {
      return null
    } finally {
      refreshPromise = null
    }
  })()

  return refreshPromise
}

function extractErrorMessage(data: Record<string, unknown>, fallback: string): string {
  if (typeof data.detail === "string") return data.detail
  for (const val of Object.values(data)) {
    if (Array.isArray(val) && typeof val[0] === "string") return val[0]
    if (typeof val === "string") return val
  }
  return fallback
}

async function request<T>(
  path: string,
  options: RequestInit & { skipAuth?: boolean; _retried?: boolean } = {}
): Promise<T> {
  const { skipAuth = false, _retried = false, headers, ...rest } = options
  const access = skipAuth ? null : tokenStorage.getAccess()

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(access ? { Authorization: `Bearer ${access}` } : {}),
      ...headers,
    },
  })

  if (response.status === 401 && !skipAuth && !_retried) {
    const newAccess = await refreshAccessToken()
    if (newAccess) {
      return request<T>(path, { ...options, _retried: true })
    }
    tokenStorage.clear()
    onAuthFailureHandler?.()
  }

  const text = await response.text()
  const data = text ? (JSON.parse(text) as Record<string, unknown>) : {}

  if (!response.ok) {
    throw new ApiError(
      extractErrorMessage(data, `Request failed (${response.status})`),
      response.status,
      data
    )
  }

  return data as T
}

export const apiClient = {
  getHealth: () => request<HealthResponse>("/health/", { skipAuth: true }),
  register: (payload: {
    full_name: string
    email: string
    password: string
    password_confirm: string
  }) =>
    request<AuthSessionResponse>("/auth/register/", {
      method: "POST",
      body: JSON.stringify(payload),
      skipAuth: true,
    }),
  login: (payload: { email: string; password: string }) =>
    request<AuthSessionResponse>("/auth/login/", {
      method: "POST",
      body: JSON.stringify(payload),
      skipAuth: true,
    }),
  logout: (refresh: string) =>
    request<{ detail: string }>("/auth/logout/", {
      method: "POST",
      body: JSON.stringify({ refresh }),
    }),
  getMe: () => request<MeResponse>("/auth/me/"),
  updateMe: (payload: {
    first_name?: string
    last_name?: string
    profile_image?: string
    learning_preferences?: Record<string, unknown>
    onboarding_completed?: boolean
  }) =>
    request<MeResponse>("/auth/me/", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  changePassword: (payload: {
    current_password: string
    new_password: string
    new_password_confirm: string
  }) =>
    request<{ detail: string }>("/auth/change-password/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getProgressOverview: () => request<ProgressOverview>("/progress/overview/"),
  getDashboard: () => request<DashboardPayload>("/students/dashboard/"),
  getModuleDetail: (moduleNumber: number) =>
    request<ModuleDetail>(`/progress/modules/${moduleNumber}/`),
  getLearningPlayer: (moduleNumber: number) =>
    request<LearningPlayerPayload>(`/learning/modules/${moduleNumber}/player/`),
  saveLearningStepProgress: (
    moduleNumber: number,
    stepType: string,
    activityState: Record<string, unknown>
  ) =>
    request<{ step_type: string; status: string; activity_state: Record<string, unknown> }>(
      `/learning/modules/${moduleNumber}/steps/${stepType}/save/`,
      {
        method: "PUT",
        body: JSON.stringify({ activity_state: activityState }),
      }
    ),
  completeLearningStep: (
    moduleNumber: number,
    stepType: string,
    activityState?: Record<string, unknown>
  ) =>
    request<ModuleDetail>(`/progress/modules/${moduleNumber}/steps/${stepType}/complete/`, {
      method: "POST",
      body: JSON.stringify(activityState ? { activity_state: activityState } : {}),
    }),
  startAssessment: (moduleNumber: number) =>
    request<{ attempt_id: string; attempt_number: number }>(
      `/progress/modules/${moduleNumber}/assessments/start/`,
      { method: "POST" }
    ),
  retryAssessment: (moduleNumber: number) =>
    request<{ attempt_id: string; attempt_number: number }>(
      `/progress/modules/${moduleNumber}/assessments/retry/`,
      { method: "POST" }
    ),
  submitAssessment: (
    moduleNumber: number,
    payload: { score: number; critical_failure?: boolean; attempt_id?: string }
  ) =>
    request<AssessmentSubmitResponse>(
      `/progress/modules/${moduleNumber}/assessments/submit/`,
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),
  completeModule: (moduleNumber: number) =>
    request<ProgressOverview>(`/progress/modules/${moduleNumber}/complete/`, {
      method: "POST",
    }),
  getModuleActivities: (moduleNumber: number) =>
    request<{ activities: LearningActivityItem[] }>(`/learning/modules/${moduleNumber}/activities/`),
  saveActivityDraft: (
    moduleNumber: number,
    activityId: string,
    responseJson: Record<string, unknown>
  ) =>
    request<ActivityAttempt>(`/learning/modules/${moduleNumber}/activities/${activityId}/save/`, {
      method: "PUT",
      body: JSON.stringify({ response_json: responseJson }),
    }),
  submitActivity: (
    moduleNumber: number,
    activityId: string,
    responseJson: Record<string, unknown>
  ) =>
    request<ActivityAttempt>(`/learning/modules/${moduleNumber}/activities/${activityId}/submit/`, {
      method: "POST",
      body: JSON.stringify({ response_json: responseJson }),
    }),
  retryActivity: (moduleNumber: number, activityId: string) =>
    request<ActivityAttempt>(`/learning/modules/${moduleNumber}/activities/${activityId}/retry/`, {
      method: "POST",
    }),
  getAssessmentDetail: (moduleNumber: number) =>
    request<AssessmentDetailPayload>(`/assessments/modules/${moduleNumber}/`),
  startAssessmentAttempt: (moduleNumber: number) =>
    request<{ attempt_id: string; attempt_number: number }>(
      `/assessments/modules/${moduleNumber}/start/`,
      { method: "POST" }
    ),
  submitAssessmentAttempt: (
    moduleNumber: number,
    payload: {
      attempt_id?: string
      answers?: { question_id: string; selected_indices?: number[]; text_answer?: string }[]
      criterion_scores?: Record<string, number>
      score?: number
    }
  ) =>
    request<AssessmentAttemptRecord>(`/assessments/modules/${moduleNumber}/submit/`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getPracticeBrand: () =>
    request<{ practice_brand: PracticeBrandData | null }>("/students/practice-brand/"),
  savePracticeBrand: (payload: Partial<PracticeBrandData>) =>
    request<{ practice_brand: PracticeBrandData }>("/students/practice-brand/", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  getBrandSamples: () =>
    request<{ samples: SampleBusinessPreset[] }>("/students/practice-brand/samples/"),
  getBrandReuseContext: (moduleNumber: number) =>
    request<{ module_number: number; practice_brand: PracticeBrandData | null }>(
      `/students/practice-brand/reuse/?module=${moduleNumber}`
    ),
  getProjectWorkspace: () =>
    request<{ sections: WorkspaceSection[] }>("/submissions/workspace/"),
  saveSubmissionDraft: (
    moduleNumber: number,
    submissionType: string,
    payloadJson: Record<string, unknown>
  ) =>
    request<SubmissionRecord>(
      `/submissions/modules/${moduleNumber}/${submissionType}/draft/`,
      {
        method: "PUT",
        body: JSON.stringify({ payload_json: payloadJson }),
      }
    ),
  submitDeliverable: (
    moduleNumber: number,
    submissionType: string,
    payloadJson: Record<string, unknown>
  ) =>
    request<SubmissionRecord>(
      `/submissions/modules/${moduleNumber}/${submissionType}/submit/`,
      {
        method: "POST",
        body: JSON.stringify({ payload_json: payloadJson }),
      }
    ),
  getGoogleAdsDraft: () => request<GoogleAdsDraftResponse>("/simulators/google-ads/draft/"),
  saveGoogleAdsDraft: (payload: Partial<GoogleAdsCampaignState>) =>
    request<GoogleAdsDraftResponse>("/simulators/google-ads/draft/", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  submitGoogleAdsSimulation: (payload: GoogleAdsCampaignState) =>
    request<GoogleAdsSimulationResult>("/simulators/google-ads/submit/", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
}
