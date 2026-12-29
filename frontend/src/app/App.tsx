import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"
import { AuthProvider } from "@/app/AuthContext"
import { ProgressionProvider } from "@/app/ProgressionContext"
import { ToastProvider } from "@/components/ui/toast"
import { ProtectedRoute, PublicOnlyRoute } from "@/features/auth/components/AuthRouteGuards"
import { ForgotPasswordPage } from "@/features/auth/ForgotPasswordPage"
import { LoginPage } from "@/features/auth/LoginPage"
import { OnboardingPage } from "@/features/auth/OnboardingPage"
import { ProfilePage } from "@/features/auth/ProfilePage"
import { RegisterPage } from "@/features/auth/RegisterPage"
import { DashboardPage } from "@/features/dashboard/DashboardPage"
import { DesignSystemShowcasePage } from "@/features/design-system/DesignSystemShowcasePage"
import { ModuleWorkspacePage } from "@/features/learning/ModuleWorkspacePage"

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/modules/:moduleNumber" element={<ModuleWorkspacePage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>

      {import.meta.env.DEV && (
        <Route path="/dev/design-system" element={<DesignSystemShowcasePage />} />
      )}

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <ProgressionProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </ProgressionProvider>
      </AuthProvider>
    </ToastProvider>
  )
}

export default App
