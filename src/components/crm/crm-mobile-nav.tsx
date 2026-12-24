'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  MessageSquare,
  Users,
  CheckSquare,
  Menu,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAdminUI } from '@/components/admin/admin-ui-context'

export function CrmMobileNav() {
  const pathname = usePathname()
  const { openMobileNav } = useAdminUI()

  if (!pathname || pathname === '/crm/login') {
    return null
  }

  const navItems = [
    { href: '/crm/dashboard', label: 'CRM', icon: LayoutDashboard },
    { href: '/crm/inbox', label: 'Inbox', icon: MessageSquare },
    { href: '/crm/contacts', label: 'Leads', icon: Users },
    { href: '/crm/tasks', label: 'Tasks', icon: CheckSquare },
  ]

  return (
    <nav
      aria-label="CRM Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden shadow-lg"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid grid-cols-5 h-16 items-center px-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const active =
            pathname === item.href ||
            (item.href !== '/crm/dashboard' && pathname.startsWith(`${item.href}/`))
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5"
            >
              <Icon
                className={cn(
                  'w-5 h-5 transition-colors',
                  active ? 'text-emerald-600 stroke-[2.4]' : 'text-slate-500'
                )}
              />
              <span
                className={cn(
                  'text-[10px] font-bold leading-none',
                  active ? 'text-emerald-700' : 'text-slate-500'
                )}
              >
                {item.label}
              </span>
            </Link>
          )
        })}

        <button
          type="button"
          onClick={openMobileNav}
          className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-slate-500 hover:text-emerald-700"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] font-bold leading-none">More</span>
        </button>
      </div>
    </nav>
  )
}
