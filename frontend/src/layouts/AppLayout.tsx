import * as React from "react"
import type { BreadcrumbItem } from "./Breadcrumbs"
import { Header } from "./Header"
import { MobileNav } from "./MobileNav"
import { Sidebar, type NavItem } from "./Sidebar"

export interface AppLayoutProps {
  navItems: NavItem[]
  breadcrumbs?: BreadcrumbItem[]
  headerActions?: React.ReactNode
  sidebarFooter?: React.ReactNode
  children: React.ReactNode
}

export function AppLayout({
  navItems,
  breadcrumbs,
  headerActions,
  sidebarFooter,
  children,
}: AppLayoutProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false)

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar items={navItems} footer={sidebarFooter} />
      <MobileNav open={mobileOpen} onClose={() => setMobileOpen(false)} items={navItems} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          breadcrumbs={breadcrumbs}
          onOpenMobileNav={() => setMobileOpen(true)}
          actions={headerActions}
        />
        <main className="flex-1 overflow-x-hidden">{children}</main>
      </div>
    </div>
  )
}
