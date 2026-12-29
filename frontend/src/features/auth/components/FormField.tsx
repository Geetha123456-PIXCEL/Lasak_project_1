import * as React from "react"
import { Eye, EyeOff } from "lucide-react"
import { Input, type InputProps } from "@/components/ui/input"

export interface FormFieldProps {
  label: string
  htmlFor: string
  required?: boolean
  error?: string
  children: React.ReactNode
}

export function FormField({ label, htmlFor, required, error, children }: FormFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-1 text-red-600">*</span>}
      </label>
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}

export interface PasswordInputProps extends Omit<InputProps, "type"> {
  label: string
  id: string
  required?: boolean
  error?: string
}

export function PasswordInput({ label, id, required, error, ...props }: PasswordInputProps) {
  const [visible, setVisible] = React.useState(false)

  return (
    <FormField label={label} htmlFor={id} required={required} error={error}>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          aria-invalid={Boolean(error)}
          className="pr-10"
          {...props}
        />
        <button
          type="button"
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          onClick={() => setVisible((prev) => !prev)}
          className="absolute top-2 right-2.5 rounded p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </FormField>
  )
}
