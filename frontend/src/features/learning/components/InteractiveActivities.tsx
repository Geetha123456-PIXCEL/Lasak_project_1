import * as React from "react"
import { ArrowDown, ArrowUp, CheckCircle2, Eye } from "lucide-react"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { InteractiveActivity } from "@/types/learning"

export interface InteractiveActivitiesProps {
  activities: InteractiveActivity[]
  savedState: Record<string, unknown>
  onStateChange: (activityId: string, value: unknown) => void
  readOnly?: boolean
}

export function InteractiveActivities({
  activities,
  savedState,
  onStateChange,
  readOnly = false,
}: InteractiveActivitiesProps) {
  if (activities.length === 0) return null

  return (
    <div className="space-y-4">
      <h3 className="text-base font-semibold text-slate-900">Interactive Activities</h3>
      {activities.map((activity) => (
        <ActivityItem
          key={activity.id}
          activity={activity}
          savedValue={savedState[activity.id]}
          onChange={(val) => onStateChange(activity.id, val)}
          readOnly={readOnly}
        />
      ))}
    </div>
  )
}

function ActivityItem({
  activity,
  savedValue,
  onChange,
  readOnly,
}: {
  activity: InteractiveActivity
  savedValue: unknown
  onChange: (val: unknown) => void
  readOnly: boolean
}) {
  const [revealed, setRevealed] = React.useState(Boolean(savedValue))
  const [selectedNode, setSelectedNode] = React.useState<string | null>(null)
  const [walkStep, setWalkStep] = React.useState(0)

  switch (activity.type) {
    case "reveal_card":
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">{activity.prompt}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setRevealed((r) => !r)
                onChange(true)
              }}
            >
              <Eye className="h-4 w-4" />
              {revealed ? "Hide Answer" : "Reveal Answer"}
            </Button>
            {revealed && (
              <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-3 text-sm text-slate-800">
                {activity.answer}
              </div>
            )}
          </CardContent>
        </Card>
      )

    case "explore_diagram": {
      const current = activity.nodes.find((n) => n.id === selectedNode) ?? activity.nodes[0]
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">{activity.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {activity.nodes.map((node) => (
                <Button
                  key={node.id}
                  type="button"
                  size="sm"
                  variant={current?.id === node.id ? "default" : "outline"}
                  onClick={() => {
                    setSelectedNode(node.id)
                    onChange(node.id)
                  }}
                >
                  {node.label}
                </Button>
              ))}
            </div>
            {current && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
                <span className="font-semibold text-slate-900">{current.label}: </span>
                {current.detail}
              </div>
            )}
          </CardContent>
        </Card>
      )
    }

    case "walkthrough":
      return (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">{activity.title}</CardTitle>
              <Badge variant="secondary">
                Step {walkStep + 1} / {activity.steps.length}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800">
              {activity.steps[walkStep]}
            </p>
            <div className="flex justify-between">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={walkStep === 0}
                onClick={() => setWalkStep((s) => Math.max(0, s - 1))}
              >
                Previous Step
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={walkStep >= activity.steps.length - 1}
                onClick={() => {
                  const next = Math.min(activity.steps.length - 1, walkStep + 1)
                  setWalkStep(next)
                  onChange({ current: next })
                }}
              >
                Next Step
              </Button>
            </div>
          </CardContent>
        </Card>
      )

    case "scenario_question":
    case "knowledge_check": {
      const selectedIdx = typeof savedValue === "number" ? savedValue : null
      const isCorrect = selectedIdx === activity.correctIndex
      return (
        <Card>
          <CardHeader className="pb-2">
            {activity.type === "scenario_question" && (
              <p className="mb-1 text-xs font-medium text-slate-500">{activity.scenario}</p>
            )}
            <CardTitle className="text-sm font-semibold">{activity.question}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {activity.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                disabled={readOnly}
                onClick={() => onChange(idx)}
                className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors cursor-pointer ${
                  selectedIdx === idx
                    ? "border-blue-600 bg-blue-50 text-blue-950"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span>{opt}</span>
                {selectedIdx === idx && <CheckCircle2 className="h-4 w-4 text-blue-600" />}
              </button>
            ))}
            {selectedIdx !== null && (
              <Alert variant={isCorrect ? "success" : "warning"} title={isCorrect ? "Correct" : "Review"}>
                {activity.explanation}
              </Alert>
            )}
          </CardContent>
        </Card>
      )
    }

    case "matching": {
      const answers = (savedValue as Record<string, string>) ?? {}
      const rightOptions = activity.pairs.map((p) => ({ label: p.right, value: p.right }))
      const allMatched = activity.pairs.every((p) => answers[p.id] === p.right)

      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">{activity.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {activity.pairs.map((pair) => (
              <div key={pair.id} className="grid items-center gap-2 sm:grid-cols-2">
                <span className="text-sm font-medium text-slate-800">{pair.left}</span>
                <Select
                  disabled={readOnly}
                  placeholder="Select match..."
                  value={answers[pair.id] ?? ""}
                  onChange={(e) => onChange({ ...answers, [pair.id]: e.target.value })}
                  options={rightOptions}
                />
              </div>
            ))}
            {Object.keys(answers).length === activity.pairs.length && (
              <Alert variant={allMatched ? "success" : "warning"}>
                {allMatched ? "All pairs matched correctly." : "Some pairs need adjustment."}
              </Alert>
            )}
          </CardContent>
        </Card>
      )
    }

    case "sorting": {
      const order = Array.isArray(savedValue) ? (savedValue as string[]) : activity.items
      const move = (idx: number, delta: -1 | 1) => {
        const target = idx + delta
        if (target < 0 || target >= order.length) return
        const copy = [...order]
        const [item] = copy.splice(idx, 1)
        copy.splice(target, 0, item)
        onChange(copy)
      }
      const isCorrectOrder =
        JSON.stringify(order) === JSON.stringify(activity.correctOrder)

      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">{activity.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {order.map((item, idx) => (
              <div
                key={item}
                className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <span>{idx + 1}. {item}</span>
                {!readOnly && (
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Move ${item} up`}
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Move ${item} down`}
                      disabled={idx === order.length - 1}
                      onClick={() => move(idx, 1)}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
            {Array.isArray(savedValue) && (
              <Alert variant={isCorrectOrder ? "success" : "info"}>
                {isCorrectOrder ? "Correct sequence!" : "Adjust the order using the arrows."}
              </Alert>
            )}
          </CardContent>
        </Card>
      )
    }

    case "short_response":
      return (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">{activity.prompt}</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              disabled={readOnly}
              placeholder={activity.placeholder ?? "Write your response..."}
              value={typeof savedValue === "string" ? savedValue : ""}
              onChange={(e) => onChange(e.target.value)}
            />
          </CardContent>
        </Card>
      )
  }
}
