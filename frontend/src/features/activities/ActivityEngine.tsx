import * as React from "react"
import { HelpCircle, RotateCcw, Save, Send } from "lucide-react"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/ui/state-views"
import { useToast } from "@/components/ui/toast"
import { ApiError, apiClient } from "@/services/apiClient"
import type { ActivityAttempt, LearningActivityItem } from "@/types/activity"
import {
  CampaignPlanningRenderer,
  ContentCreationRenderer,
  KeywordClassificationRenderer,
  MultipleChoiceRenderer,
  ShortAnswerRenderer,
  WorkflowDesignRenderer,
} from "./renderers/ActivityRenderers"

export interface ActivityEngineProps {
  moduleNumber: number
  readOnly?: boolean
}

export function ActivityEngine({ moduleNumber, readOnly = false }: ActivityEngineProps) {
  const { toast } = useToast()
  const [activities, setActivities] = React.useState<LearningActivityItem[]>([])
  const [drafts, setDrafts] = React.useState<Record<string, Record<string, unknown>>>({})
  const [showHints, setShowHints] = React.useState<Record<string, boolean>>({})
  const [loading, setLoading] = React.useState(true)
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  const loadActivities = React.useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiClient.getModuleActivities(moduleNumber)
      setActivities(res.activities)
      const initialDrafts: Record<string, Record<string, unknown>> = {}
      for (const act of res.activities) {
        initialDrafts[act.id] = act.latest_attempt?.response_json ?? {}
      }
      setDrafts(initialDrafts)
    } catch {
      setActivities([])
    } finally {
      setLoading(false)
    }
  }, [moduleNumber])

  React.useEffect(() => {
    void loadActivities()
  }, [loadActivities])

  const updateAttemptInState = (actId: string, attempt: ActivityAttempt) => {
    setActivities((prev) =>
      prev.map((a) =>
        a.id === actId
          ? {
              ...a,
              latest_attempt: attempt,
              attempt_history: [
                ...a.attempt_history.filter((h) => h.attempt_id !== attempt.attempt_id),
                attempt,
              ],
            }
          : a
      )
    )
  }

  const handleSave = async (act: LearningActivityItem) => {
    setBusyId(act.id)
    setErrors((e) => ({ ...e, [act.id]: "" }))
    try {
      const attempt = await apiClient.saveActivityDraft(moduleNumber, act.id, drafts[act.id] ?? {})
      updateAttemptInState(act.id, attempt)
      toast({ title: "Activity draft saved", variant: "success" })
    } catch (err) {
      setErrors((e) => ({
        ...e,
        [act.id]: err instanceof ApiError ? err.message : "Failed to save draft.",
      }))
    } finally {
      setBusyId(null)
    }
  }

  const handleSubmit = async (act: LearningActivityItem) => {
    setBusyId(act.id)
    setErrors((e) => ({ ...e, [act.id]: "" }))
    try {
      const attempt = await apiClient.submitActivity(moduleNumber, act.id, drafts[act.id] ?? {})
      updateAttemptInState(act.id, attempt)
      toast({
        title: attempt.passed ? "Activity completed" : "Needs revision",
        variant: attempt.passed ? "success" : "warning",
      })
    } catch (err) {
      setErrors((e) => ({
        ...e,
        [act.id]: err instanceof ApiError ? err.message : "Submission failed.",
      }))
    } finally {
      setBusyId(null)
    }
  }

  const handleRetry = async (act: LearningActivityItem) => {
    setBusyId(act.id)
    try {
      const attempt = await apiClient.retryActivity(moduleNumber, act.id)
      setDrafts((d) => ({ ...d, [act.id]: {} }))
      updateAttemptInState(act.id, attempt)
    } finally {
      setBusyId(null)
    }
  }

  if (loading) return <Skeleton className="h-48 w-full" />
  if (activities.length === 0) {
    return (
      <EmptyState
        title="No practical activities configured yet"
        description="Practical exercises for this module will appear here once published."
      />
    )
  }

  return (
    <div className="space-y-6">
      {activities.map((act) => {
        const latest = act.latest_attempt
        const fb = latest?.feedback_json
        const isCompleted = latest?.status === "completed"
        const isBusy = busyId === act.id
        const value = drafts[act.id] ?? {}
        const onChange = (next: Record<string, unknown>) =>
          setDrafts((d) => ({ ...d, [act.id]: next }))

        return (
          <Card key={act.id}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="outline">{act.activity_type.replace(/_/g, " ")}</Badge>
                <div className="flex items-center gap-2">
                  {latest && (
                    <Badge variant={isCompleted ? "success" : "warning"}>
                      Attempt #{latest.attempt_number} • {latest.status.replace(/_/g, " ")}
                      {latest.score !== null ? ` (${latest.score}%)` : ""}
                    </Badge>
                  )}
                </div>
              </div>
              <CardTitle className="pt-1 text-lg">{act.title}</CardTitle>
              {act.learning_objective && (
                <CardDescription>Objective: {act.learning_objective}</CardDescription>
              )}
            </CardHeader>

            <CardContent className="space-y-4">
              {act.instructions && <p className="text-sm text-slate-700">{act.instructions}</p>}

              {errors[act.id] && <Alert variant="error">{errors[act.id]}</Alert>}

              {/* Reusable Renderer Dispatch */}
              {act.activity_type === "multiple_choice" && (
                <MultipleChoiceRenderer activity={act} value={value} onChange={onChange} disabled={readOnly || isCompleted} />
              )}
              {act.activity_type === "short_answer" && (
                <ShortAnswerRenderer activity={act} value={value} onChange={onChange} disabled={readOnly || isCompleted} />
              )}
              {act.activity_type === "keyword_classification" && (
                <KeywordClassificationRenderer activity={act} value={value} onChange={onChange} disabled={readOnly || isCompleted} />
              )}
              {act.activity_type === "campaign_planning" && (
                <CampaignPlanningRenderer activity={act} value={value} onChange={onChange} disabled={readOnly || isCompleted} />
              )}
              {act.activity_type === "content_creation" && (
                <ContentCreationRenderer activity={act} value={value} onChange={onChange} disabled={readOnly || isCompleted} />
              )}
              {act.activity_type === "workflow_design" && (
                <WorkflowDesignRenderer activity={act} value={value} onChange={onChange} disabled={readOnly || isCompleted} />
              )}

              {/* Hints */}
              {act.hints.length > 0 && (
                <div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowHints((h) => ({ ...h, [act.id]: !h[act.id] }))}
                  >
                    <HelpCircle className="h-4 w-4" />
                    {showHints[act.id] ? "Hide Hint" : "Show Hint"}
                  </Button>
                  {showHints[act.id] && (
                    <Alert variant="info" className="mt-2">
                      {act.hints[0]}
                    </Alert>
                  )}
                </div>
              )}

              {/* Action Controls */}
              {!readOnly && (
                <div className="flex flex-wrap gap-2">
                  {!isCompleted && (
                    <>
                      <Button type="button" variant="outline" size="sm" disabled={isBusy} onClick={() => void handleSave(act)}>
                        <Save className="h-4 w-4" />
                        Save Draft
                      </Button>
                      <Button type="button" size="sm" disabled={isBusy} onClick={() => void handleSubmit(act)}>
                        <Send className="h-4 w-4" />
                        Submit Activity
                      </Button>
                    </>
                  )}
                  {latest && latest.completed_at && (
                    <Button type="button" variant="secondary" size="sm" disabled={isBusy} onClick={() => void handleRetry(act)}>
                      <RotateCcw className="h-4 w-4" />
                      Retry Activity
                    </Button>
                  )}
                </div>
              )}

              {/* 5-Part Structured Feedback */}
              {fb && latest?.completed_at && (
                <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                  {fb.correct_points && fb.correct_points.length > 0 && (
                    <div>
                      <p className="font-semibold text-emerald-800">What you did correctly:</p>
                      <ul className="list-disc pl-5 text-slate-700">
                        {fb.correct_points.map((pt, i) => <li key={i}>{pt}</li>)}
                      </ul>
                    </div>
                  )}
                  {fb.improvements && fb.improvements.length > 0 && (
                    <div>
                      <p className="font-semibold text-amber-800">What needs improvement:</p>
                      <ul className="list-disc pl-5 text-slate-700">
                        {fb.improvements.map((imp, i) => <li key={i}>{imp}</li>)}
                      </ul>
                    </div>
                  )}
                  {fb.why_it_matters && (
                    <p><span className="font-semibold text-slate-900">Why it matters: </span>{fb.why_it_matters}</p>
                  )}
                  {fb.hint && (
                    <p><span className="font-semibold text-slate-900">Hint: </span>{fb.hint}</p>
                  )}
                  {fb.next_action && (
                    <p><span className="font-semibold text-slate-900">Recommended next action: </span>{fb.next_action}</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
