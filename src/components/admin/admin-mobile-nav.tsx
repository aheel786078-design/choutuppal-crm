'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Store,
  CheckSquare,
  Newspaper,
  Menu,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAdminUI } from '@/components/admin/admin-ui-context'

export function AdminMobileNav() {
  const pathname = usePathname()
  const { openMobileNav } = useAdminUI()

  if (!pathname || pathname === '/admin/login') {
    return null
  }

  const navItems = [
    { href: '/admin/dashboard', label: 'Admin', icon: LayoutDashboard },
    { href: '/admin/listings', label: 'Listings', icon: Store },
    { href: '/admin/approvals', label: 'Approvals', icon: CheckSquare },
    { href: '/admin/news', label: 'CMS', icon: Newspaper },
  ]

  return (
    <nav
      aria-label="Admin Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden shadow-lg"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid grid-cols-5 h-16 items-center px-1">
        {navItems.map((item) => {
          const Icon = item.icon
          const active =
            pathname === item.href ||
            (item.href !== '/admin/dashboard' && pathname.startsWith(`${item.href}/`))
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center gap-0.5 py-1.5"
            >
              <Icon
                className={cn(
                  'w-5 h-5 transition-colors',
                  active ? 'text-blue-700 stroke-[2.4]' : 'text-slate-500'
                )}
              />
              <span
                className={cn(
                  'text-[10px] font-bold leading-none',
                  active ? 'text-blue-700' : 'text-slate-500'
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
          className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-slate-500 hover:text-blue-700"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] font-bold leading-none">More</span>
        </button>
      </div>
    </nav>
  )
}
