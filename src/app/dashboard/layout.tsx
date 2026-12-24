import React from 'react'
import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'My Business Dashboard | Choutuppal App',
  description: 'Standalone Merchant & User Dashboard — Manage listings, WhatsApp leads & 24h stories.',
  manifest: '/dashboard/manifest.webmanifest',
  applicationName: 'My Choutuppal',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'My Choutuppal',
  },
}

export const viewport: Viewport = {
  themeColor: '#094AA8',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <>{children}</>
}
