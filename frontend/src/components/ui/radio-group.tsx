import { cn } from "@/lib/utils"

export interface RadioOption {
  value: string
  label: string
  description?: string
  disabled?: boolean
}

export interface RadioGroupProps {
  name: string
  value: string
  onValueChange: (value: string) => void
  options: RadioOption[]
  className?: string
}

export function RadioGroup({ name, value, onValueChange, options, className }: RadioGroupProps) {
  return (
    <div role="radiogroup" className={cn("space-y-2", className)}>
      {options.map((opt) => {
        const isSelected = value === opt.value
        return (
          <label
            key={opt.value}
            className={cn(
              "flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-3 transition-colors cursor-pointer hover:bg-slate-50",
              isSelected && "border-blue-600 bg-blue-50/40",
              opt.disabled && "cursor-not-allowed opacity-50"
            )}
          >
            <input
              type="radio"
              name={name}
              value={opt.value}
              checked={isSelected}
              disabled={opt.disabled}
              onChange={() => onValueChange(opt.value)}
              className="mt-0.5 h-4 w-4 accent-blue-600"
            />
            <div className="space-y-0.5">
              <span className="block text-sm font-medium text-slate-900">{opt.label}</span>
              {opt.description && (
                <span className="block text-xs text-slate-500">{opt.description}</span>
              )}
            </div>
          </label>
        )
      })}
    </div>
  )
}
