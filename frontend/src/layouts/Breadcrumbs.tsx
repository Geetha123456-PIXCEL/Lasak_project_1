import { ChevronRight } from "lucide-react"
import { Link } from "react-router-dom"
import { cn } from "@/lib/utils"

export interface BreadcrumbItem {
  label: string
  to?: string
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[]
  className?: string
}

export function Breadcrumbs({ items, className }: BreadcrumbsProps) {
  return (
    <nav aria-label="Breadcrumb" className={cn("flex items-center gap-1.5 text-sm text-slate-500", className)}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1
        return (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
            {item.to && !isLast ? (
              <Link to={item.to} className="hover:text-slate-900 transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className={cn(isLast && "font-medium text-slate-900")}>{item.label}</span>
            )}
          </span>
        )
      })}
    </nav>
  )
}
