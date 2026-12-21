import React from 'react'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getAuthenticatedUser } from '@/lib/auth-server'
import { CRMSidebar } from '@/components/crm/crm-sidebar'
import { AdminUIProvider } from '@/components/admin/admin-ui-context'
import { AdminCommandPalette } from '@/components/admin/admin-command-palette'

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
        <main className="flex-1 min-w-0 flex flex-col bg-slate-50 overflow-y-auto">
          {children}
        </main>
        <AdminCommandPalette />
      </div>
    </AdminUIProvider>
  )
}
