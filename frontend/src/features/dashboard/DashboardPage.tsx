import * as React from "react"
import {
  ArrowRight,
  Bell,
  Briefcase,
  CheckCircle2,
  Clock,
  FolderKanban,
  LayoutDashboard,
  Lock,
  PlayCircle,
  User as UserIcon,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "@/app/AuthContext"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dropdown } from "@/components/ui/dropdown-menu"
import { ProgressBar, ProgressRing } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState, ErrorState } from "@/components/ui/state-views"
import { AppLayout } from "@/layouts/AppLayout"
import { ContentSection, PageContainer } from "@/layouts/PageContainer"
import type { NavItem } from "@/layouts/Sidebar"
import { ApiError, apiClient } from "@/services/apiClient"
import type { DashboardPayload } from "@/types/dashboard"

export function DashboardPage() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const [data, setData] = React.useState<DashboardPayload | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const loadDashboard = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const payload = await apiClient.getDashboard()
      setData(payload)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load student dashboard.")
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void loadDashboard()
  }, [loadDashboard])

  const handleLogout = async () => {
    await logout()
    navigate("/login", { replace: true })
  }

  const currentModNum = data?.course_progress.current_module_number ?? 1
  const navItems: NavItem[] = [
    { label: "Dashboard", to: "/dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      label: `Module ${String(currentModNum).padStart(2, "0")}`,
      to: `/modules/${currentModNum}`,
      icon: <PlayCircle className="h-4 w-4" />,
      badge: "Active",
    },
    { label: "Practice Brand", to: "/brand", icon: <Briefcase className="h-4 w-4" /> },
    { label: "Project Workspace", to: "/workspace", icon: <FolderKanban className="h-4 w-4" /> },
    { label: "My Profile", to: "/profile", icon: <UserIcon className="h-4 w-4" /> },
  ]

  const headerActions = (
    <div className="flex items-center gap-2">
      <Dropdown
        trigger={
          <Button variant="outline" size="sm" aria-label="Notifications">
            <Bell className="h-4 w-4" />
            <span className="ml-1 text-xs">{data?.notifications.unread_count ?? 0}</span>
          </Button>
        }
        items={
          data && data.notifications.items.length > 0
            ? data.notifications.items.map((n) => ({
                label: n.title,
                onSelect: () => {},
              }))
            : [{ label: "No new notifications", disabled: true, onSelect: () => {} }]
        }
      />
      <Dropdown
        trigger={
          <Button variant="outline" size="sm">
            <UserIcon className="h-4 w-4" />
            <span className="hidden sm:inline">{data?.student.first_name || "Account"}</span>
          </Button>
        }
        items={[
          { label: "My Profile", onSelect: () => navigate("/profile") },
          { label: "Sign Out", destructive: true, onSelect: () => void handleLogout() },
        ]}
      />
    </div>
  )

  const phases = React.useMemo(() => {
    if (!data) return []
    const map = new Map<number, { number: number; title: string; modules: DashboardPayload["modules"] }>()
    for (const mod of data.modules) {
      if (!map.has(mod.phase_number)) {
        map.set(mod.phase_number, { number: mod.phase_number, title: mod.phase_title, modules: [] })
      }
      map.get(mod.phase_number)!.modules.push(mod)
    }
    return Array.from(map.values())
  }, [data])

  const cp = data?.course_progress
  const stats = data?.statistics
  const hasNoProgress =
    stats &&
    stats.modules_completed === 0 &&
    stats.learning_steps_completed === 0 &&
    stats.assessments_attempted === 0

  return (
    <AppLayout
      navItems={navItems}
      breadcrumbs={[{ label: "Dashboard" }]}
      headerActions={headerActions}
    >
      <PageContainer
        title={data ? `Welcome back, ${data.student.full_name}` : "Student Dashboard"}
        description={data ? data.course_progress.course_title : "Loading your learning workspace..."}
      >
        {loading ? (
          <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-3">
              <Skeleton className="h-48 md:col-span-2" />
              <Skeleton className="h-48" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
              <Skeleton className="h-24" />
            </div>
            <Skeleton className="h-64 w-full" />
          </div>
        ) : error || !data || !cp || !stats ? (
          <ErrorState
            title="Unable to load dashboard"
            description={error ?? "An unexpected error occurred while fetching your progress."}
            actionLabel="Retry"
            onAction={() => void loadDashboard()}
          />
        ) : (
          <>
            {hasNoProgress && (
              <Alert variant="info" title="Ready to begin Module 01">
                You have not completed any learning steps yet. Start with Module 01 to build your
                Practice Brand and unlock the rest of the curriculum.
              </Alert>
            )}

            {/* Continue Learning & Course Progress */}
            <div className="grid gap-6 md:grid-cols-3">
              <Card className="md:col-span-2">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="default">
                      Phase {cp.current_phase_number}: {cp.current_phase_title}
                    </Badge>
                    <Badge variant="warning">Continue Learning</Badge>
                  </div>
                  <CardTitle className="pt-2 text-xl">
                    Module {String(cp.current_module_number).padStart(2, "0")}: {cp.current_module_title}
                  </CardTitle>
                  <CardDescription>{cp.current_module_description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                    <span className="text-slate-500">Current step: </span>
                    <span className="font-semibold text-slate-900">{cp.current_step_label}</span>
                  </div>
                  <ProgressBar
                    value={(cp.current_module_completed_steps / cp.current_module_total_steps) * 100}
                    label={`Module Step Progress (${cp.current_module_completed_steps} / ${cp.current_module_total_steps} steps)`}
                    showValue
                  />
                  <Button onClick={() => navigate(`/modules/${cp.current_module_number}`)}>
                    Continue Learning
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>

              <Card className="flex flex-col justify-between p-6">
                <div className="flex flex-col items-center text-center">
                  <ProgressRing value={cp.completion_percentage} size={104} strokeWidth={8} />
                  <h3 className="mt-3 text-base font-semibold text-slate-900">Course Progress</h3>
                  <p className="text-sm text-slate-500">
                    {cp.completed_modules} of {cp.total_modules} modules completed
                  </p>
                </div>
                <div className="mt-4 space-y-1 border-t border-slate-200 pt-3 text-xs text-slate-600">
                  <p>Current Phase: <span className="font-medium text-slate-900">Phase {cp.current_phase_number}</span></p>
                  <p>Current Module: <span className="font-medium text-slate-900">Module {String(cp.current_module_number).padStart(2, "0")}</span></p>
                </div>
              </Card>
            </div>

            {/* Real Learning Statistics */}
            <ContentSection title="Learning Statistics">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <Card>
                  <CardHeader className="p-4 pb-1">
                    <CardDescription>Modules Completed</CardDescription>
                    <CardTitle className="text-2xl">{stats.modules_completed}</CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="p-4 pb-1">
                    <CardDescription>Steps Completed</CardDescription>
                    <CardTitle className="text-2xl">{stats.learning_steps_completed}</CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="p-4 pb-1">
                    <CardDescription>Assessments Attempted</CardDescription>
                    <CardTitle className="text-2xl">{stats.assessments_attempted}</CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="p-4 pb-1">
                    <CardDescription>Average Score</CardDescription>
                    <CardTitle className="text-2xl">
                      {stats.average_assessment_score !== null ? (
                        `${stats.average_assessment_score}%`
                      ) : (
                        <span className="text-sm font-normal text-slate-400">No attempts yet</span>
                      )}
                    </CardTitle>
                  </CardHeader>
                </Card>
                <Card>
                  <CardHeader className="p-4 pb-1">
                    <CardDescription>Learning Streak</CardDescription>
                    <CardTitle className="text-2xl">
                      {stats.learning_streak_days !== null ? (
                        `${stats.learning_streak_days}d`
                      ) : (
                        <span className="text-sm font-normal text-slate-400">No streak yet</span>
                      )}
                    </CardTitle>
                  </CardHeader>
                </Card>
              </div>
            </ContentSection>

            {/* 4-Phase, 18-Module Sequential Roadmap */}
            <ContentSection
              title="Learning Roadmap (Modules 01–18)"
              description="Modules unlock sequentially after passing each mastery assessment."
            >
              <div className="space-y-6">
                {phases.map((phase) => (
                  <div key={phase.number} className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-700">
                      Phase {phase.number}: {phase.title}
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {phase.modules.map((mod) => {
                        const badgeVariant =
                          mod.display_label === "Completed"
                            ? "success"
                            : mod.display_label === "In progress" || mod.display_label === "Available next"
                              ? "warning"
                              : "secondary"

                        return (
                          <Card
                            key={mod.module_number}
                            className={mod.is_unlocked ? "border-slate-200" : "border-slate-200 bg-slate-50/70 opacity-75"}
                          >
                            <CardHeader className="p-4 pb-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-slate-500">
                                  Module {String(mod.module_number).padStart(2, "0")}
                                </span>
                                <Badge variant={badgeVariant}>{mod.display_label}</Badge>
                              </div>
                              <CardTitle className="text-sm font-semibold">{mod.title}</CardTitle>
                            </CardHeader>
                            <CardContent className="p-4 pt-2">
                              {mod.is_completed ? (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="w-full"
                                  onClick={() => navigate(`/modules/${mod.module_number}`)}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                  Open for Revision
                                </Button>
                              ) : mod.is_unlocked ? (
                                <Button
                                  size="sm"
                                  className="w-full"
                                  onClick={() => navigate(`/modules/${mod.module_number}`)}
                                >
                                  Continue
                                </Button>
                              ) : (
                                <div className="flex items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white py-1.5 text-xs font-medium text-slate-400">
                                  <Lock className="h-3.5 w-3.5" />
                                  Locked
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </ContentSection>

            {/* Recent Learning Activity */}
            <ContentSection title="Recent Activity">
              {data.recent_activity.length === 0 ? (
                <EmptyState
                  title="No recent learning activity"
                  description="Your completed steps, submissions, and assessment results will appear here."
                  actionLabel={`Start Module ${String(cp.current_module_number).padStart(2, "0")}`}
                  onAction={() => navigate(`/modules/${cp.current_module_number}`)}
                />
              ) : (
                <Card>
                  <CardContent className="divide-y divide-slate-200 p-0">
                    {data.recent_activity.map((ev, i) => (
                      <div key={`${ev.type}-${ev.timestamp}-${i}`} className="flex items-start justify-between gap-4 p-4">
                        <div className="flex items-start gap-3">
                          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                          <div>
                            <p className="text-sm font-medium text-slate-900">{ev.title}</p>
                            <p className="text-xs text-slate-500">{ev.description}</p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs text-slate-400">
                          {new Date(ev.timestamp).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </ContentSection>
          </>
        )}
      </PageContainer>
    </AppLayout>
  )
}
