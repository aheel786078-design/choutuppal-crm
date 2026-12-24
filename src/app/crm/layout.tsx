import React from 'react'
import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getAuthenticatedUser } from '@/lib/auth-server'
import { CRMSidebar } from '@/components/crm/crm-sidebar'
import { CrmMobileNav } from '@/components/crm/crm-mobile-nav'
import { AdminUIProvider } from '@/components/admin/admin-ui-context'
import { AdminCommandPalette } from '@/components/admin/admin-command-palette'

export const metadata: Metadata = {
  title: 'Choutuppal WhatsApp CRM',
  description: 'Dedicated Mobile & Desktop WhatsApp CRM Workspace — Live Inbox, Leads, Tasks & Flows.',
  manifest: '/crm/manifest.webmanifest',
  applicationName: 'Choutuppal CRM',
  icons: {
    icon: [
      { url: '/pwa-icons/crm-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-icons/crm-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/pwa-icons/crm-192.png', sizes: '192x192', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Choutuppal CRM',
  },
}

export const viewport: Viewport = {
  themeColor: '#008069',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
}

export default async function CRMLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const reqHeaders = await headers()
  const pathname = reqHeaders.get('x-pathname') || ''

  // Render /crm/login standalone without the CRM Sidebar or auth redirect loop
  if (pathname === '/crm/login') {
    return <>{children}</>
  }

  const user = await getAuthenticatedUser()
  if (!user) {
    redirect('/crm/login?redirect=/crm')
  }

  const hasAdminAccess =
    user.role === 'SUPER_ADMIN' ||
    user.role === 'PLATFORM_OPERATOR' ||
    user.role === 'FRANCHISE_ADMIN' ||
    user.role === 'FRANCHISE_STAFF'

  if (!hasAdminAccess) {
    redirect('/dashboard')
  }

  return (
    <AdminUIProvider>
      <div className="flex min-h-screen bg-slate-50 text-slate-900 relative">
        <CRMSidebar />
        <main className="flex-1 min-w-0 flex flex-col bg-slate-50 overflow-y-auto pb-16 md:pb-0">
          {children}
        </main>
        <CrmMobileNav />
        <AdminCommandPalette />
      </div>
    </AdminUIProvider>
  )
}
