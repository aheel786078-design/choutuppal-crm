import React from 'react'
import type { Metadata, Viewport } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getAuthenticatedUser } from '@/lib/auth-server'
import { AdminSidebar } from '@/components/admin/admin-sidebar'
import { AdminMobileNav } from '@/components/admin/admin-mobile-nav'
import { AdminUIProvider } from '@/components/admin/admin-ui-context'
import { AdminCommandPalette } from '@/components/admin/admin-command-palette'

export const metadata: Metadata = {
  title: 'Choutuppal Admin Portal',
  description: 'Dedicated Mobile & Desktop Admin Portal — Manage Directory, Approvals, Franchises & CMS.',
  manifest: '/admin/manifest.webmanifest',
  applicationName: 'Choutuppal Admin',
  icons: {
    icon: [
      { url: '/pwa-icons/admin-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-icons/admin-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/pwa-icons/admin-192.png', sizes: '192x192', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Choutuppal Admin',
  },
}

export const viewport: Viewport = {
  themeColor: '#1D4ED8',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const reqHeaders = await headers()
  const pathname = reqHeaders.get('x-pathname') || ''

  // Render /admin/login standalone without the Admin Sidebar or auth redirect loop
  if (pathname === '/admin/login') {
    return <>{children}</>
  }

  const user = await getAuthenticatedUser()
  if (!user) {
    redirect('/admin/login?redirect=/admin')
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
      <div className="flex min-h-screen bg-slate-50 text-slate-900 relative selection:bg-emerald-600 selection:text-white">
        <AdminSidebar />
        <main className="flex-1 min-w-0 flex flex-col bg-slate-50 overflow-y-auto w-full pb-16 md:pb-0">
          {children}
        </main>
        <AdminMobileNav />
        <AdminCommandPalette />
      </div>
    </AdminUIProvider>
  )
}
