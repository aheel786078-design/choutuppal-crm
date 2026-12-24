'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Workflow,
  Zap,
  MessageSquare,
  Users,
  Send,
  Kanban,
  Settings,
  ArrowLeft,
  LayoutDashboard,
  CheckSquare,
  FileText,
  BarChart3,
  X,
  Globe,
  Download,
} from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useAdminUI } from '@/components/admin/admin-ui-context'

interface CrmNavItem {
  href: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
}

interface CrmNavSection {
  title: string
  items: CrmNavItem[]
}

const CRM_SECTIONS: CrmNavSection[] = [
  {
    title: 'Overview & Insights',
    items: [
      { href: '/crm/dashboard', label: 'CRM Dashboard', icon: LayoutDashboard },
      { href: '/crm/analytics', label: 'Analytics & Lead Scoring', icon: BarChart3, badge: 'Hot' },
    ],
  },
  {
    title: 'Leads, Tasks & Sales',
    items: [
      { href: '/crm/inbox', label: 'WhatsApp Live Inbox', icon: MessageSquare, badge: 'Live' },
      { href: '/crm/contacts', label: 'Contacts & Segments', icon: Users },
      { href: '/crm/pipelines', label: 'Sales Pipelines (Kanban)', icon: Kanban },
      { href: '/crm/tasks', label: 'Follow-ups & Call Tasks', icon: CheckSquare, badge: 'Tasks' },
    ],
  },
  {
    title: 'Automation & Campaigns',
    items: [
      { href: '/crm/flows', label: 'Interactive Flows Builder', icon: Workflow },
      { href: '/crm/automations', label: 'Automation Rules', icon: Zap },
      { href: '/crm/templates', label: 'Quick Reply Templates', icon: FileText, badge: 'WA' },
      { href: '/crm/broadcasts', label: 'Broadcast Campaigns', icon: Send },
    ],
  },
  {
    title: 'Configuration',
    items: [
      { href: '/crm/settings', label: 'CRM & WhatsApp Settings', icon: Settings, badge: 'API' },
    ],
  },
]

export function CRMSidebar() {
  const pathname = usePathname()
  const { isMobileNavOpen, closeMobileNav } = useAdminUI()

  const sidebarContent = (
    <>
      {/* Brand Header */}
      <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-emerald-50/80 via-teal-50/50 to-white flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-emerald-600 via-teal-600 to-blue-600 flex items-center justify-center text-white font-black text-xs shadow-sm">
            CRM
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-bold text-sm text-slate-900 tracking-tight truncate">
              WhatsApp CRM
            </h1>
            <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Sales &amp; Bot Workspace
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={closeMobileNav}
          aria-label="Close menu"
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200 transition-colors md:hidden cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Nav Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
        {CRM_SECTIONS.map((sec) => (
          <div key={sec.title} className="space-y-1">
            <div className="px-3 mb-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400">
              {sec.title}
            </div>

            {sec.items.map((item) => {
              const Icon = item.icon
              const isActive =
                pathname === item.href ||
                (item.href !== '/crm/dashboard' && pathname?.startsWith(`${item.href}/`))
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={closeMobileNav}
                  className={cn(
                    'flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all group',
                    isActive
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={cn(
                        'w-4 h-4 shrink-0',
                        isActive ? 'text-white' : 'text-slate-500 group-hover:text-emerald-700'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span
                      className={cn(
                        'text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0',
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
        ))}
      </div>

      {/* Footer Switcher */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/80 space-y-1.5 text-xs">
        <button
          type="button"
          onClick={() => {
            closeMobileNav()
            window.dispatchEvent(new Event('crm-request-pwa-install'))
            toast.info('To install CRM-only App, tap browser menu (⋮) → "Install app / Add to Home Screen" while on CRM.')
          }}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors font-bold shadow-sm cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install CRM App (PWA)</span>
        </button>
        <Link
          href="/admin/dashboard"
          onClick={closeMobileNav}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-blue-700 hover:border-blue-300 transition-colors font-bold shadow-sm"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-blue-600" />
          <span>Switch to Admin Portal</span>
        </Link>
        <Link
          href="/"
          target="_blank"
          onClick={closeMobileNav}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors font-medium"
        >
          <Globe className="w-3.5 h-3.5 text-slate-500" />
          <span>Open Choutuppal.in</span>
        </Link>
      </div>
    </>
  )

  return (
    <>
      <aside className="w-64 bg-white text-slate-800 border-r border-slate-200 shadow-sm hidden md:flex flex-col shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {isMobileNavOpen && (
        <div
          onClick={closeMobileNav}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-72 bg-white text-slate-800 shadow-2xl flex flex-col md:hidden transform transition-transform duration-200 ease-in-out',
          isMobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {sidebarContent}
      </aside>
    </>
  )
}
