import * as React from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "@/app/AuthContext"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ApiError } from "@/services/apiClient"
import { FormField, PasswordInput } from "./components/FormField"

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [passwordConfirm, setPasswordConfirm] = React.useState("")
  const [errors, setErrors] = React.useState<{
    fullName?: string
    email?: string
    password?: string
    passwordConfirm?: string
    form?: string
  }>({})
  const [submitting, setSubmitting] = React.useState(false)

  const validate = () => {
    const next: typeof errors = {}
    if (!fullName.trim() || fullName.trim().length < 2) {
      next.fullName = "Full name is required (at least 2 characters)."
    }
    if (!email.trim()) next.email = "Email address is required."
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = "Enter a valid email address."

    if (!password) next.password = "Password is required."
    else if (password.length < 8) next.password = "Password must be at least 8 characters."

    if (!passwordConfirm) next.passwordConfirm = "Please confirm your password."
    else if (password !== passwordConfirm) next.passwordConfirm = "Passwords do not match."

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    setErrors({})
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        password_confirm: passwordConfirm,
      })
      navigate("/onboarding", { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors({ form: err.message })
      } else {
        setErrors({ form: "Registration failed. Please try again." })
      }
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
          <CardTitle className="text-xl">Create student account</CardTitle>
          <CardDescription>Start your 18-module Agentic Digital Marketing journey</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {errors.form && (
              <Alert variant="error" title="Registration error">
                {errors.form}
              </Alert>
            )}

            <FormField label="Full name" htmlFor="reg-name" required error={errors.fullName}>
              <Input
                id="reg-name"
                type="text"
                autoComplete="name"
                placeholder="Priya Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </FormField>

            <FormField label="Email address" htmlFor="reg-email" required error={errors.email}>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="priya@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormField>

            <PasswordInput
              id="reg-password"
              label="Password"
              required
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
            />

            <PasswordInput
              id="reg-password-confirm"
              label="Confirm password"
              required
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              error={errors.passwordConfirm}
            />

            <Button type="submit" className="w-full" isLoading={submitting} disabled={submitting}>
              Create Account
            </Button>

            <p className="text-center text-sm text-slate-600">
              Already have an account?{" "}
              <Link to="/login" className="font-medium text-blue-600 hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
