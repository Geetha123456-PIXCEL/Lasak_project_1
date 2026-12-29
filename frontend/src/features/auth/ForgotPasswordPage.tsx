import { Link } from "react-router-dom"
import { Alert } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-xl">Password Reset</CardTitle>
          <CardDescription>Self-service email recovery status</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert variant="warning" title="Email Service Unavailable">
            Automated password-reset emails are not configured in this environment. Please contact
            your cohort instructor or platform administrator to reset your password.
          </Alert>
          <Link to="/login" className="block">
            <Button variant="outline" className="w-full">
              Back to Sign In
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
