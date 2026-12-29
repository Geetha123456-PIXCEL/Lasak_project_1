import * as React from "react"
import { LayoutDashboard, LogOut, User as UserIcon } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "@/app/AuthContext"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { useToast } from "@/components/ui/toast"
import { AppLayout } from "@/layouts/AppLayout"
import { ContentSection, PageContainer } from "@/layouts/PageContainer"
import type { NavItem } from "@/layouts/Sidebar"
import { ApiError, apiClient } from "@/services/apiClient"
import { FormField, PasswordInput } from "./components/FormField"

export function ProfilePage() {
  const { user, profile, updateProfile, logout } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [firstName, setFirstName] = React.useState(user?.first_name ?? "")
  const [lastName, setLastName] = React.useState(user?.last_name ?? "")
  const [profileImage, setProfileImage] = React.useState(profile?.profile_image ?? "")
  const [pace, setPace] = React.useState(
    String((profile?.learning_preferences as Record<string, unknown>)?.pace ?? "self_paced")
  )
  const [savingProfile, setSavingProfile] = React.useState(false)
  const [profileError, setProfileError] = React.useState<string | null>(null)

  const [currentPassword, setCurrentPassword] = React.useState("")
  const [newPassword, setNewPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [savingPw, setSavingPw] = React.useState(false)
  const [pwError, setPwError] = React.useState<string | null>(null)

  const navItems: NavItem[] = [
    { label: "Dashboard", to: "/dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "My Profile", to: "/profile", icon: <UserIcon className="h-4 w-4" /> },
  ]

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!firstName.trim()) {
      setProfileError("First name is required.")
      return
    }
    setSavingProfile(true)
    setProfileError(null)
    try {
      await updateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        profile_image: profileImage.trim(),
        learning_preferences: { ...(profile?.learning_preferences ?? {}), pace },
      })
      toast({ title: "Profile updated", variant: "success" })
    } catch (err) {
      setProfileError(err instanceof ApiError ? err.message : "Failed to update profile.")
    } finally {
      setSavingProfile(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentPassword || !newPassword || newPassword !== confirmPassword) {
      setPwError("Please fill all fields and ensure new passwords match.")
      return
    }
    setSavingPw(true)
    setPwError(null)
    try {
      await apiClient.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirm: confirmPassword,
      })
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
      toast({ title: "Password updated", variant: "success" })
    } catch (err) {
      setPwError(err instanceof ApiError ? err.message : "Failed to change password.")
    } finally {
      setSavingPw(false)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate("/login", { replace: true })
  }

  return (
    <AppLayout
      navItems={navItems}
      breadcrumbs={[{ label: "Dashboard", to: "/dashboard" }, { label: "Profile" }]}
      headerActions={
        <Button variant="outline" size="sm" onClick={() => void handleLogout()}>
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      }
    >
      <PageContainer title="Student Profile" description="Manage your personal details and password.">
        <div className="grid gap-6 md:grid-cols-2">
          <ContentSection title="Account Details">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Personal Information</CardTitle>
                  <Badge variant="secondary">{user?.role ?? "student"}</Badge>
                </div>
                <CardDescription>{user?.email}</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  {profileError && <Alert variant="error">{profileError}</Alert>}
                  <FormField label="First name" htmlFor="prof-first" required>
                    <Input
                      id="prof-first"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Last name" htmlFor="prof-last">
                    <Input
                      id="prof-last"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Profile image URL" htmlFor="prof-img">
                    <Input
                      id="prof-img"
                      type="url"
                      placeholder="https://example.com/avatar.png"
                      value={profileImage}
                      onChange={(e) => setProfileImage(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Learning pace" htmlFor="prof-pace">
                    <Select
                      id="prof-pace"
                      value={pace}
                      onChange={(e) => setPace(e.target.value)}
                      options={[
                        { label: "Self-paced", value: "self_paced" },
                        { label: "Evening cohort", value: "evening" },
                        { label: "Weekend intensive", value: "weekend" },
                      ]}
                    />
                  </FormField>
                  <Button type="submit" isLoading={savingProfile} disabled={savingProfile}>
                    Save Profile
                  </Button>
                </form>
              </CardContent>
            </Card>
          </ContentSection>

          <ContentSection title="Security">
            <Card>
              <CardHeader>
                <CardTitle>Change Password</CardTitle>
                <CardDescription>Verify your current password before setting a new one.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleChangePassword} className="space-y-4">
                  {pwError && <Alert variant="error">{pwError}</Alert>}
                  <PasswordInput
                    id="cur-pw"
                    label="Current password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                  <PasswordInput
                    id="new-pw"
                    label="New password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <PasswordInput
                    id="conf-pw"
                    label="Confirm new password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <Button type="submit" variant="secondary" isLoading={savingPw} disabled={savingPw}>
                    Update Password
                  </Button>
                </form>
              </CardContent>
            </Card>
          </ContentSection>
        </div>
      </PageContainer>
    </AppLayout>
  )
}
