import * as React from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "@/app/AuthContext"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ApiError } from "@/services/apiClient"
import { FormField, PasswordInput } from "./components/FormField"

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [errors, setErrors] = React.useState<{ email?: string; password?: string; form?: string }>({})
  const [submitting, setSubmitting] = React.useState(false)

  const validate = () => {
    const next: typeof errors = {}
    if (!email.trim()) next.email = "Email address is required."
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Enter a valid email address."
    if (!password) next.password = "Password is required."
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    setErrors({})
    try {
      await login({ email: email.trim(), password })
      navigate("/dashboard", { replace: true })
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Unable to sign in. Please try again."
      setErrors({ form: msg })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
            DM
          </div>
          <CardTitle className="text-xl">Sign in to your account</CardTitle>
          <CardDescription>Digital Marketing with Agentic AI Learning Platform</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {errors.form && (
              <Alert variant="error" title="Sign in failed">
                {errors.form}
              </Alert>
            )}

            <FormField label="Email address" htmlFor="login-email" required error={errors.email}>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormField>

            <PasswordInput
              id="login-password"
              label="Password"
              required
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
            />

            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-xs font-medium text-blue-600 hover:underline">
                Forgot password?
              </Link>
            </div>

            <Button type="submit" className="w-full" isLoading={submitting} disabled={submitting}>
              Sign In
            </Button>

            <p className="text-center text-sm text-slate-600">
              New student?{" "}
              <Link to="/register" className="font-medium text-blue-600 hover:underline">
                Create an account
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
