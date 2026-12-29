import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useAuth } from "@/app/AuthContext"
import { Skeleton } from "@/components/ui/skeleton"

export function ProtectedRoute() {
  const { isAuthenticated, isLoading, profile } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="mx-auto max-w-md space-y-4 p-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (profile && !profile.onboarding_completed && location.pathname !== "/onboarding") {
    return <Navigate to="/onboarding" replace />
  }

  return <Outlet />
}

export function PublicOnlyRoute() {
  const { isAuthenticated, isLoading, profile } = useAuth()

  if (isLoading) {
    return (
      <div className="mx-auto max-w-md space-y-4 p-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
      </div>
    )
  }

  if (isAuthenticated) {
    const target = profile && !profile.onboarding_completed ? "/onboarding" : "/dashboard"
    return <Navigate to={target} replace />
  }

  return <Outlet />
}
