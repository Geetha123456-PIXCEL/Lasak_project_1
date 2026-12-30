import * as React from "react"
import { ArrowLeft, ArrowRight, CheckCircle2, ClipboardCheck, RotateCcw, XCircle } from "lucide-react"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ConfirmationDialog } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { ProgressBar } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/toast"
import { ApiError, apiClient } from "@/services/apiClient"
import type { AssessmentAttemptRecord, AssessmentDetailPayload } from "@/types/assessment"

export interface AssessmentPlayerProps {
  moduleNumber: number
  onPassed?: () => void
  onCompleteModule?: () => void
}

type Stage = "intro" | "questions" | "review" | "results"

export function AssessmentPlayer({ moduleNumber, onPassed, onCompleteModule }: AssessmentPlayerProps) {
  const { toast } = useToast()
  const [detail, setDetail] = React.useState<AssessmentDetailPayload | null>(null)
  const [stage, setStage] = React.useState<Stage>("intro")
  const [currentIdx, setCurrentIdx] = React.useState(0)
  const [answers, setAnswers] = React.useState<
    Record<string, { selected_indices?: number[]; text_answer?: string }>
  >({})
  const [criterionScores, setCriterionScores] = React.useState<Record<string, number>>({})
  const [fallbackScore, setFallbackScore] = React.useState("80")
  const [activeAttemptId, setActiveAttemptId] = React.useState<string | undefined>(undefined)
  const [latestResultAttempt, setLatestResultAttempt] = React.useState<AssessmentAttemptRecord | null>(null)
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  const [loading, setLoading] = React.useState(true)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const loadDetail = React.useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await apiClient.getAssessmentDetail(moduleNumber)
      setDetail(data)
      if (data.criteria.length > 0) {
        const initCrit: Record<string, number> = {}
        for (const c of data.criteria) initCrit[c.code] = c.weight
        setCriterionScores(initCrit)
      }
      const lastEvaluated = [...data.attempts].reverse().find((a) => a.result !== null) ?? null
      if (lastEvaluated) {
        setLatestResultAttempt(lastEvaluated)
        setStage("results")
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load assessment.")
    } finally {
      setLoading(false)
    }
  }, [moduleNumber])

  React.useEffect(() => {
    void loadDetail()
  }, [loadDetail])

  const handleStart = async () => {
    setBusy(true)
    setError(null)
    try {
      const started = await apiClient.startAssessmentAttempt(moduleNumber)
      setActiveAttemptId(started.attempt_id)
      setAnswers({})
      setCurrentIdx(0)
      setStage("questions")
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Cannot start assessment.")
    } finally {
      setBusy(false)
    }
  }

  const handleSubmit = async () => {
    if (!detail) return
    setBusy(true)
    setError(null)
    try {
      const answerPayload = detail.questions.map((q) => ({
        question_id: q.id,
        selected_indices: answers[q.id]?.selected_indices ?? [],
        text_answer: answers[q.id]?.text_answer ?? "",
      }))
      const payload =
        detail.questions.length > 0 || detail.criteria.length > 0
          ? {
              attempt_id: activeAttemptId,
              answers: detail.questions.length > 0 ? answerPayload : undefined,
              criterion_scores: detail.criteria.length > 0 ? criterionScores : undefined,
            }
          : {
              attempt_id: activeAttemptId,
              score: Number(fallbackScore),
            }

      const evaluated = await apiClient.submitAssessmentAttempt(moduleNumber, payload)
      setLatestResultAttempt(evaluated)
      setStage("results")
      await loadDetail()
      if (evaluated.result?.passed) {
        toast({ title: "Mastery Check Passed", variant: "success" })
        onPassed?.()
      } else {
        toast({ title: "Mastery threshold not met", variant: "warning" })
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Submission failed.")
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <Skeleton className="h-56 w-full" />
  if (!detail) return error ? <Alert variant="error">{error}</Alert> : null

  const questions = detail.questions
  const currentQ = questions[currentIdx]
  const hasPassedAny = detail.attempts.some((a) => a.result?.passed)

  const toggleOption = (qId: string, idx: number, multi: boolean) => {
    const cur = answers[qId]?.selected_indices ?? []
    const next = multi
      ? cur.includes(idx)
        ? cur.filter((i) => i !== idx)
        : [...cur, idx]
      : [idx]
    setAnswers((prev) => ({ ...prev, [qId]: { ...prev[qId], selected_indices: next } }))
  }

  return (
    <Card className="border-slate-200 bg-slate-50/60">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="outline">{detail.assessment_type.replace(/_/g, " ")}</Badge>
          <Badge variant="secondary">
            Passing: {detail.passing_score}/{detail.max_score}
            {detail.remaining_attempts !== null ? ` • ${detail.remaining_attempts} attempts left` : ""}
          </Badge>
        </div>
        <CardTitle className="flex items-center gap-2 pt-1 text-lg">
          <ClipboardCheck className="h-5 w-5 text-blue-600" />
          {detail.title}
        </CardTitle>
        {detail.description && <CardDescription>{detail.description}</CardDescription>}
      </CardHeader>

      <CardContent className="space-y-5">
        {error && <Alert variant="error">{error}</Alert>}

        {stage === "intro" && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">{detail.instructions}</p>
            {detail.time_limit_minutes && (
              <p className="text-xs text-slate-500">Time limit: {detail.time_limit_minutes} minutes</p>
            )}
            {detail.criteria.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                <p className="mb-2 font-semibold text-slate-900">Evaluation Rubric (Total 100 pts)</p>
                <ul className="space-y-1 text-slate-600">
                  {detail.criteria.map((c) => (
                    <li key={c.code} className="flex justify-between">
                      <span>{c.title} {c.is_critical ? "(Critical)" : ""}</span>
                      <span className="font-medium">{c.weight} pts</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {!detail.is_read_only && (
              <Button onClick={() => void handleStart()} disabled={busy}>
                Start Assessment
              </Button>
            )}
          </div>
        )}

        {stage === "questions" && (
          <div className="space-y-4">
            {questions.length > 0 ? (
              <>
                <ProgressBar
                  value={((currentIdx + 1) / questions.length) * 100}
                  label={`Question ${currentIdx + 1} of ${questions.length}`}
                  showValue
                />
                <div className="flex flex-wrap gap-1.5">
                  {questions.map((q, i) => {
                    const answered =
                      (answers[q.id]?.selected_indices?.length ?? 0) > 0 ||
                      Boolean(answers[q.id]?.text_answer?.trim())
                    return (
                      <Button
                        key={q.id}
                        type="button"
                        size="sm"
                        variant={i === currentIdx ? "default" : answered ? "secondary" : "outline"}
                        onClick={() => setCurrentIdx(i)}
                      >
                        Q{i + 1}
                      </Button>
                    )
                  })}
                </div>

                {currentQ && (
                  <Card>
                    <CardHeader className="pb-2">
                      {currentQ.scenario_text && (
                        <p className="mb-1 text-xs text-slate-500">{currentQ.scenario_text}</p>
                      )}
                      <CardTitle className="text-base">{currentQ.question_text}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {currentQ.question_type === "short_answer" ? (
                        <Textarea
                          placeholder="Write your answer..."
                          value={answers[currentQ.id]?.text_answer ?? ""}
                          onChange={(e) =>
                            setAnswers((prev) => ({
                              ...prev,
                              [currentQ.id]: { text_answer: e.target.value },
                            }))
                          }
                        />
                      ) : (
                        currentQ.options.map((opt, idx) => {
                          const multi = currentQ.question_type === "multiple_choice"
                          const checked = (answers[currentQ.id]?.selected_indices ?? []).includes(idx)
                          return (
                            <label
                              key={idx}
                              className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-sm cursor-pointer ${
                                checked ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white"
                              }`}
                            >
                              <input
                                type={multi ? "checkbox" : "radio"}
                                name={`q-${currentQ.id}`}
                                checked={checked}
                                onChange={() => toggleOption(currentQ.id, idx, multi)}
                                className="h-4 w-4 accent-blue-600"
                              />
                              <span>{opt}</span>
                            </label>
                          )
                        })
                      )}
                    </CardContent>
                  </Card>
                )}

                <div className="flex justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  {currentIdx < questions.length - 1 ? (
                    <Button type="button" onClick={() => setCurrentIdx((i) => i + 1)}>
                      Next
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button type="button" onClick={() => setStage("review")}>
                      Review Answers
                    </Button>
                  )}
                </div>
              </>
            ) : detail.criteria.length > 0 ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-600">Self/Rubric Criterion Scoring:</p>
                {detail.criteria.map((c) => (
                  <div key={c.code} className="flex items-center justify-between gap-4 rounded-lg border bg-white p-3">
                    <span className="text-sm font-medium">{c.title} (max {c.weight})</span>
                    <Input
                      type="number"
                      min={0}
                      max={c.weight}
                      className="w-24"
                      value={criterionScores[c.code] ?? 0}
                      onChange={(e) =>
                        setCriterionScores((prev) => ({ ...prev, [c.code]: Number(e.target.value) }))
                      }
                    />
                  </div>
                ))}
                <Button type="button" onClick={() => setStage("review")}>
                  Review Submission
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <label htmlFor="fallback-score" className="block text-xs font-medium text-slate-600">
                  Assessment Score (%)
                </label>
                <Input
                  id="fallback-score"
                  type="number"
                  min={0}
                  max={100}
                  value={fallbackScore}
                  onChange={(e) => setFallbackScore(e.target.value)}
                />
                <Button type="button" onClick={() => setStage("review")}>
                  Review & Submit
                </Button>
              </div>
            )}
          </div>
        )}

        {stage === "review" && (
          <div className="space-y-4">
            <Alert variant="info" title="Review Your Answers">
              Confirm all responses before final submission.
            </Alert>
            {questions.map((q, idx) => {
              const ans = answers[q.id]
              const hasAns = (ans?.selected_indices?.length ?? 0) > 0 || Boolean(ans?.text_answer?.trim())
              return (
                <div key={q.id} className="flex items-center justify-between rounded-lg border bg-white p-3 text-sm">
                  <span>Q{idx + 1}. {q.question_text}</span>
                  <Badge variant={hasAns ? "success" : "warning"}>
                    {hasAns ? "Answered" : "Unanswered"}
                  </Badge>
                </div>
              )
            })}
            <div className="flex justify-between">
              <Button variant="outline" onClick={() => setStage("questions")}>
                Back to Questions
              </Button>
              <Button onClick={() => setConfirmOpen(true)} disabled={busy}>
                Submit Assessment
              </Button>
            </div>
          </div>
        )}

        {stage === "results" && latestResultAttempt?.result && (
          <div className="space-y-4">
            <Alert
              variant={latestResultAttempt.result.passed ? "success" : "error"}
              title={`Attempt #${latestResultAttempt.attempt_number}: ${latestResultAttempt.result.final_score}% — ${
                latestResultAttempt.result.passed ? "Passed" : "Not Passed"
              }`}
            >
              {latestResultAttempt.result.feedback_summary}
            </Alert>

            {latestResultAttempt.result.weak_criteria.length > 0 && (
              <Alert variant="warning" title="Areas to Improve">
                Weak criteria: {latestResultAttempt.result.weak_criteria.join(", ")}. Recommended topics:{" "}
                {latestResultAttempt.result.recommended_topics.join(", ") || "Review module concepts"}.
              </Alert>
            )}

            {latestResultAttempt.answers.length > 0 && (
              <div className="space-y-2">
                {latestResultAttempt.answers.map((a) => (
                  <div key={a.question_id} className="rounded-lg border bg-white p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{a.question_text}</span>
                      {a.is_correct ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-600" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {a.marks_awarded}/{a.max_marks} marks — {a.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {!detail.is_read_only && (detail.remaining_attempts === null || detail.remaining_attempts > 0) && (
                <Button variant="outline" onClick={() => void handleStart()} disabled={busy}>
                  <RotateCcw className="h-4 w-4" />
                  Retry Assessment
                </Button>
              )}
              {!detail.is_read_only && hasPassedAny && onCompleteModule && (
                <Button onClick={onCompleteModule}>
                  Complete Module {String(moduleNumber).padStart(2, "0")}
                </Button>
              )}
            </div>

            {detail.attempts.length > 0 && (
              <div className="space-y-1.5 border-t border-slate-200 pt-3">
                <p className="text-xs font-semibold uppercase text-slate-500">Previous Attempts</p>
                {detail.attempts.map((a) => (
                  <div key={a.attempt_id} className="flex justify-between text-xs text-slate-600">
                    <span>Attempt #{a.attempt_number}</span>
                    <span>
                      {a.result
                        ? `${a.result.final_score}% (${a.result.passed ? "Passed" : "Failed"})`
                        : "In progress"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <ConfirmationDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          title="Confirm Final Submission"
          description="Once submitted, this attempt will be graded on the server. Are you ready to submit?"
          confirmLabel="Submit Now"
          onConfirm={() => void handleSubmit()}
        />
      </CardContent>
    </Card>
  )
}
