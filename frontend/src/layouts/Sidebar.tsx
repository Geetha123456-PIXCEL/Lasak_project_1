import * as React from "react"
import { NavLink } from "react-router-dom"
import { Lock } from "lucide-react"
import { cn } from "@/lib/utils"

export interface NavItem {
  label: string
  to: string
  icon?: React.ReactNode
  locked?: boolean
  badge?: string
}

export interface SidebarProps {
  brandTitle?: string
  items: NavItem[]
  footer?: React.ReactNode
  className?: string
}

export function Sidebar({ brandTitle = "Agentic Marketing", items, footer, className }: SidebarProps) {
  return (
    <aside
      className={cn(
        "hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-slate-200 lg:bg-white",
        className
      )}
    >
      <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
          DM
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">{brandTitle}</p>
          <p className="truncate text-xs text-slate-500">Learning Platform</p>
        </div>
      </div>

      <nav aria-label="Primary navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) =>
          item.locked ? (
            <div
              key={item.label}
              aria-disabled="true"
              className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-400 cursor-not-allowed"
            >
              <span className="flex items-center gap-2.5 truncate">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              <Lock className="h-3.5 w-3.5 shrink-0" />
            </div>
          ) : (
            <NavLink
              key={item.label}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                )
              }
            >
              <span className="flex items-center gap-2.5 truncate">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                  {item.badge}
                </span>
              )}
            </NavLink>
          )
        )}
      </nav>

      {footer && <div className="border-t border-slate-200 p-4">{footer}</div>}
    </aside>
  )
}
