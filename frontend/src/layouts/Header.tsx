import * as React from "react"
import { Menu } from "lucide-react"
import { Breadcrumbs, type BreadcrumbItem } from "./Breadcrumbs"

export interface HeaderProps {
  breadcrumbs?: BreadcrumbItem[]
  onOpenMobileNav: () => void
  actions?: React.ReactNode
}

export function Header({ breadcrumbs, onOpenMobileNav, actions }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={onOpenMobileNav}
          className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
        {breadcrumbs && breadcrumbs.length > 0 && (
          <div className="truncate">
            <Breadcrumbs items={breadcrumbs} />
          </div>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  )
}
