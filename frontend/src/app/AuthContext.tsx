import * as React from "react"
import { apiClient, setOnAuthFailure, tokenStorage } from "@/services/apiClient"
import type { StudentProfile, UserSummary } from "@/types/auth"

interface AuthContextValue {
  user: UserSummary | null
  profile: StudentProfile | null
  isAuthenticated: boolean
  isLoading: boolean
  register: (payload: {
    full_name: string
    email: string
    password: string
    password_confirm: string
  }) => Promise<void>
  login: (payload: { email: string; password: string }) => Promise<void>
  logout: () => Promise<void>
  refreshMe: () => Promise<void>
  updateProfile: (payload: {
    first_name?: string
    last_name?: string
    profile_image?: string
    learning_preferences?: Record<string, unknown>
    onboarding_completed?: boolean
  }) => Promise<void>
}

const AuthContext = React.createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<UserSummary | null>(null)
  const [profile, setProfile] = React.useState<StudentProfile | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)

  const clearSession = React.useCallback(() => {
    tokenStorage.clear()
    setUser(null)
    setProfile(null)
  }, [])

  React.useEffect(() => {
    setOnAuthFailure(clearSession)
  }, [clearSession])

  const refreshMe = React.useCallback(async () => {
    const access = tokenStorage.getAccess()
    if (!access) {
      setIsLoading(false)
      return
    }
    try {
      const data = await apiClient.getMe()
      setUser(data.user)
      setProfile(data.profile)
    } catch {
      clearSession()
    } finally {
      setIsLoading(false)
    }
  }, [clearSession])

  React.useEffect(() => {
    void refreshMe()
  }, [refreshMe])

  const register = async (payload: {
    full_name: string
    email: string
    password: string
    password_confirm: string
  }) => {
    const res = await apiClient.register(payload)
    tokenStorage.setTokens(res.tokens.access, res.tokens.refresh)
    setUser(res.user)
    setProfile(res.profile)
  }

  const login = async (payload: { email: string; password: string }) => {
    const res = await apiClient.login(payload)
    tokenStorage.setTokens(res.tokens.access, res.tokens.refresh)
    setUser(res.user)
    setProfile(res.profile)
  }

  const logout = async () => {
    const refresh = tokenStorage.getRefresh()
    try {
      if (refresh) {
        await apiClient.logout(refresh)
      }
    } catch {
      // Clear local session even if token was already expired
    } finally {
      clearSession()
    }
  }

  const updateProfile = async (payload: {
    first_name?: string
    last_name?: string
    profile_image?: string
    learning_preferences?: Record<string, unknown>
    onboarding_completed?: boolean
  }) => {
    const res = await apiClient.updateMe(payload)
    setUser(res.user)
    setProfile(res.profile)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAuthenticated: Boolean(user),
        isLoading,
        register,
        login,
        logout,
        refreshMe,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = React.useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
