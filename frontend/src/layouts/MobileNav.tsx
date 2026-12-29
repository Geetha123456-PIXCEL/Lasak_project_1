import { NavLink } from "react-router-dom"
import { Lock, X } from "lucide-react"
import { cn } from "@/lib/utils"
import type { NavItem } from "./Sidebar"

export interface MobileNavProps {
  open: boolean
  onClose: () => void
  brandTitle?: string
  items: NavItem[]
}

export function MobileNav({ open, onClose, brandTitle = "Agentic Marketing", items }: MobileNavProps) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-slate-900/50" onClick={onClose} />
      <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-sm font-bold text-white">
              DM
            </div>
            <span className="text-sm font-semibold text-slate-900">{brandTitle}</span>
          </div>
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Mobile navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
          {items.map((item) =>
            item.locked ? (
              <div
                key={item.label}
                aria-disabled="true"
                className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-400"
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
                onClick={onClose}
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
      </aside>
    </div>
  )
}
