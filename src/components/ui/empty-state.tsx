'use client'

import React from 'react'
import Link from 'next/link'
import { Inbox, SearchX } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  title: string
  description: string
  icon?: 'inbox' | 'search'
  actionLabel?: string
  actionHref?: string
  onAction?: () => void
  className?: string
}

export function EmptyState({
  title,
  description,
  icon = 'inbox',
  actionLabel,
  actionHref,
  onAction,
  className,
}: EmptyStateProps) {
  const Icon = icon === 'search' ? SearchX : Inbox

  return (
    <div
      className={cn(
        'bg-white border border-dashed border-slate-300 rounded-3xl p-8 sm:p-10 text-center flex flex-col items-center justify-center shadow-sm',
        className
      )}
    >
      <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 grid place-items-center mb-3">
        <Icon className="w-7 h-7" />
      </div>
      <h3 className="text-sm sm:text-base font-bold text-slate-900">{title}</h3>
      <p className="text-xs text-slate-500 max-w-sm mt-1 leading-relaxed">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-4 inline-flex items-center px-4 py-2 rounded-xl gradient-brand text-white text-xs font-bold shadow-sm hover:opacity-95 transition"
        >
          {actionLabel}
        </Link>
      )}
      {actionLabel && !actionHref && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center px-4 py-2 rounded-xl gradient-brand text-white text-xs font-bold shadow-sm hover:opacity-95 transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
