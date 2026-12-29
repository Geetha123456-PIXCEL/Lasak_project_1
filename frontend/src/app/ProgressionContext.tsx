import * as React from "react"
import { useAuth } from "@/app/AuthContext"
import { apiClient } from "@/services/apiClient"
import type { ProgressOverview } from "@/types/progress"

interface ProgressionContextValue {
  overview: ProgressOverview | null
  isLoading: boolean
  refreshOverview: () => Promise<void>
}

const ProgressionContext = React.createContext<ProgressionContextValue | null>(null)

export function ProgressionProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  const [overview, setOverview] = React.useState<ProgressOverview | null>(null)
  const [isLoading, setIsLoading] = React.useState(false)

  const refreshOverview = React.useCallback(async () => {
    if (!isAuthenticated) {
      setOverview(null)
      return
    }
    setIsLoading(true)
    try {
      const data = await apiClient.getProgressOverview()
      setOverview(data)
    } catch {
      setOverview(null)
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated])

  React.useEffect(() => {
    void refreshOverview()
  }, [refreshOverview])

  return (
    <ProgressionContext.Provider value={{ overview, isLoading, refreshOverview }}>
      {children}
    </ProgressionContext.Provider>
  )
}

export function useProgression() {
  const ctx = React.useContext(ProgressionContext)
  if (!ctx) throw new Error("useProgression must be used within ProgressionProvider")
  return ctx
}
