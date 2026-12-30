import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { LearningActivityItem } from "@/types/activity"

export interface RendererProps {
  activity: LearningActivityItem
  value: Record<string, unknown>
  onChange: (next: Record<string, unknown>) => void
  disabled?: boolean
}

export function MultipleChoiceRenderer({ activity, value, onChange, disabled }: RendererProps) {
  const options = Array.isArray(activity.input_config.options)
    ? (activity.input_config.options as string[])
    : []
  const allowMultiple = Boolean(activity.input_config.allow_multiple)
  const selected = Array.isArray(value.selected_indices) ? (value.selected_indices as number[]) : []

  const toggle = (idx: number) => {
    if (allowMultiple) {
      const next = selected.includes(idx) ? selected.filter((i) => i !== idx) : [...selected, idx]
      onChange({ ...value, selected_indices: next })
    } else {
      onChange({ ...value, selected_indices: [idx] })
    }
  }

  return (
    <div className="space-y-2" role="group" aria-label={activity.title}>
      {options.map((opt, idx) => {
        const isChecked = selected.includes(idx)
        return (
          <label
            key={idx}
            className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors cursor-pointer ${
              isChecked ? "border-blue-600 bg-blue-50 text-blue-950" : "border-slate-200 bg-white hover:bg-slate-50"
            }`}
          >
            <input
              type={allowMultiple ? "checkbox" : "radio"}
              name={`mcq-${activity.id}`}
              checked={isChecked}
              disabled={disabled}
              onChange={() => toggle(idx)}
              className="h-4 w-4 accent-blue-600"
            />
            <span>{opt}</span>
          </label>
        )
      })}
    </div>
  )
}

export function ShortAnswerRenderer({ value, onChange, disabled }: RendererProps) {
  return (
    <Textarea
      disabled={disabled}
      placeholder="Write your answer here..."
      value={typeof value.text === "string" ? value.text : ""}
      onChange={(e) => onChange({ ...value, text: e.target.value })}
    />
  )
}

export function KeywordClassificationRenderer({ activity, value, onChange, disabled }: RendererProps) {
  const keywords = Array.isArray(activity.input_config.keywords)
    ? (activity.input_config.keywords as string[])
    : []
  const classifications =
    (value.classifications as Record<string, string>) ?? {}

  const intentOptions = [
    { label: "Informational", value: "informational" },
    { label: "Navigational", value: "navigational" },
    { label: "Commercial", value: "commercial" },
    { label: "Transactional", value: "transactional" },
  ]

  return (
    <div className="space-y-3">
      {keywords.map((kw) => (
        <div key={kw} className="grid items-center gap-2 rounded-lg border border-slate-200 bg-slate-50/50 p-3 sm:grid-cols-2">
          <span className="text-sm font-medium text-slate-900">{kw}</span>
          <Select
            aria-label={`Intent for ${kw}`}
            disabled={disabled}
            placeholder="Select search intent..."
            value={classifications[kw] ?? ""}
            onChange={(e) =>
              onChange({
                ...value,
                classifications: { ...classifications, [kw]: e.target.value },
              })
            }
            options={intentOptions}
          />
        </div>
      ))}
    </div>
  )
}

export function CampaignPlanningRenderer({ activity, value, onChange, disabled }: RendererProps) {
  const availableChannels = Array.isArray(activity.input_config.channels)
    ? (activity.input_config.channels as string[])
    : ["Google Search", "Meta Ads", "SEO & Content", "Email & WhatsApp"]
  const selectedChannels = Array.isArray(value.channels) ? (value.channels as string[]) : []
  const budgetMap = (value.budget_allocation as Record<string, number>) ?? {}

  const toggleChannel = (channel: string, checked: boolean) => {
    const nextChannels = checked
      ? [...selectedChannels, channel]
      : selectedChannels.filter((c) => c !== channel)
    const nextBudget = { ...budgetMap }
    if (!checked) delete nextBudget[channel]
    else if (nextBudget[channel] === undefined) nextBudget[channel] = 0
    onChange({ ...value, channels: nextChannels, budget_allocation: nextBudget })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-700">Campaign Objective</label>
        <Input
          disabled={disabled}
          placeholder="e.g., Generate 100 qualified leads in 30 days"
          value={typeof value.objective === "string" ? value.objective : ""}
          onChange={(e) => onChange({ ...value, objective: e.target.value })}
        />
      </div>

      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-700">Target Audience</label>
        <Input
          disabled={disabled}
          placeholder="e.g., Working professionals aged 25-40 in Bengaluru"
          value={typeof value.target_audience === "string" ? value.target_audience : ""}
          onChange={(e) => onChange({ ...value, target_audience: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <label className="block text-sm font-medium text-slate-700">Channels & Budget Allocation</label>
        <div className="space-y-2">
          {availableChannels.map((ch) => {
            const checked = selectedChannels.includes(ch)
            return (
              <div key={ch} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                <Checkbox
                  label={ch}
                  checked={checked}
                  disabled={disabled}
                  onChange={(e) => toggleChannel(ch, e.target.checked)}
                />
                {checked && (
                  <div className="w-36">
                    <Input
                      type="number"
                      min={0}
                      disabled={disabled}
                      aria-label={`Budget for ${ch}`}
                      placeholder="Budget"
                      value={budgetMap[ch] ?? 0}
                      onChange={(e) =>
                        onChange({
                          ...value,
                          budget_allocation: {
                            ...budgetMap,
                            [ch]: Number(e.target.value || 0),
                          },
                        })
                      }
                    />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export function ContentCreationRenderer({ value, onChange, disabled }: RendererProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-700">Headline / Title</label>
        <Input
          disabled={disabled}
          placeholder="Write a clear, compelling headline..."
          value={typeof value.headline === "string" ? value.headline : ""}
          onChange={(e) => onChange({ ...value, headline: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <label className="block text-sm font-medium text-slate-700">Content Body & CTA</label>
        <Textarea
          disabled={disabled}
          placeholder="Write your post, description, or copy with a clear Call-to-Action..."
          value={typeof value.body === "string" ? value.body : ""}
          onChange={(e) => onChange({ ...value, body: e.target.value })}
        />
      </div>
    </div>
  )
}

interface WorkflowStep {
  role: string
  label: string
}

export function WorkflowDesignRenderer({ value, onChange, disabled }: RendererProps) {
  const steps = Array.isArray(value.steps) ? (value.steps as WorkflowStep[]) : []
  const [newRole, setNewRole] = [
    typeof value._draftRole === "string" ? value._draftRole : "trigger",
    (r: string) => onChange({ ...value, _draftRole: r }),
  ]

  const roleOptions = [
    { label: "Trigger (e.g., Form / Schedule)", value: "trigger" },
    { label: "Processing (AI / Data)", value: "processing" },
    { label: "Conditions (IF / ELSE)", value: "conditions" },
    { label: "Approval (Human-in-the-Loop)", value: "approval" },
    { label: "Output (Email / Sheet / CRM)", value: "output" },
  ]

  const addStep = () => {
    const labelMap: Record<string, string> = {
      trigger: "Trigger Event",
      processing: "AI Processing",
      conditions: "Condition Check",
      approval: "Human Approval",
      output: "Final Output Action",
    }
    onChange({
      ...value,
      steps: [...steps, { role: newRole, label: labelMap[newRole] ?? newRole }],
    })
  }

  const move = (idx: number, delta: -1 | 1) => {
    const target = idx + delta
    if (target < 0 || target >= steps.length) return
    const copy = [...steps]
    const [item] = copy.splice(idx, 1)
    copy.splice(target, 0, item)
    onChange({ ...value, steps: copy })
  }

  const remove = (idx: number) => {
    onChange({ ...value, steps: steps.filter((_, i) => i !== idx) })
  }

  return (
    <div className="space-y-4">
      {!disabled && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-56 flex-1">
            <Select
              aria-label="Workflow stage role"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              options={roleOptions}
            />
          </div>
          <Button type="button" size="sm" variant="outline" onClick={addStep}>
            <Plus className="h-4 w-4" />
            Add Step
          </Button>
        </div>
      )}

      <div className="space-y-2">
        {steps.map((step, idx) => (
          <div
            key={`${step.role}-${idx}`}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3"
          >
            <div className="flex items-center gap-2">
              <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase text-slate-700">
                {idx + 1}. {step.role}
              </span>
              <span className="text-sm text-slate-800">{step.label}</span>
            </div>
            {!disabled && (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Move step ${idx + 1} up`}
                  disabled={idx === 0}
                  onClick={() => move(idx, -1)}
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Move step ${idx + 1} down`}
                  disabled={idx === steps.length - 1}
                  onClick={() => move(idx, 1)}
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove step ${idx + 1}`}
                  onClick={() => remove(idx)}
                >
                  <Trash2 className="h-4 w-4 text-red-600" />
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
