import * as React from "react"
import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  label?: string
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, id, checked, onChange, disabled, ...props }, ref) => {
    const generatedId = React.useId()
    const inputId = id ?? generatedId

    return (
      <label
        htmlFor={inputId}
        className={cn(
          "inline-flex items-center gap-2 text-sm text-slate-700 select-none cursor-pointer",
          disabled && "cursor-not-allowed opacity-50",
          className
        )}
      >
        <span className="relative flex h-4 w-4 items-center justify-center">
          <input
            id={inputId}
            ref={ref}
            type="checkbox"
            checked={checked}
            onChange={onChange}
            disabled={disabled}
            className="peer sr-only"
            {...props}
          />
          <span className="flex h-4 w-4 items-center justify-center rounded border border-slate-300 bg-white transition-colors peer-checked:border-blue-600 peer-checked:bg-blue-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 peer-focus-visible:ring-offset-1">
            <Check className="h-3 w-3 text-white opacity-0 transition-opacity peer-checked:opacity-100" />
          </span>
        </span>
        {label && <span>{label}</span>}
      </label>
    )
  }
)
Checkbox.displayName = "Checkbox"
