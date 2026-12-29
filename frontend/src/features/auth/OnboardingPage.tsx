import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "@/app/AuthContext"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function OnboardingPage() {
  const { user, updateProfile } = useAuth()
  const navigate = useNavigate()
  const [saving, setSaving] = React.useState(false)

  const handleContinue = async () => {
    setSaving(true)
    try {
      await updateProfile({ onboarding_completed: true })
      navigate("/dashboard", { replace: true })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-xl">Welcome, {user?.first_name || "Student"}!</CardTitle>
          <CardDescription>
            Your account is ready. Here is how the 18-module learning path works:
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-600">
          <ul className="list-disc space-y-2 pl-5">
            <li>Modules unlock strictly in order from Module 01 through Module 18.</li>
            <li>In Module 01, you will choose one Practice Brand to carry through every task.</li>
            <li>Each module requires practical completion and a mastery check before advancing.</li>
          </ul>
          <Button className="w-full" onClick={() => void handleContinue()} isLoading={saving}>
            Continue to Student Dashboard
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
