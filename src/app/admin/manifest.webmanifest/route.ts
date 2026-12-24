import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { detectAppFlavorFromHost } from '@/lib/pwa-apps'

export const dynamic = 'force-dynamic'

export async function GET() {
  const reqHeaders = await headers()
  const hostFlavor = detectAppFlavorFromHost(reqHeaders.get('host'))
  const isDedicatedSubdomain = hostFlavor === 'admin'

  const manifest = {
    name: 'Choutuppal Admin Portal',
    short_name: 'Choutuppal Admin',
    description: 'Standalone Admin Portal — Manage Listings, Approval Queue, Franchises, News/Blog CMS & Settings.',
    start_url: isDedicatedSubdomain ? '/?source=pwa' : '/admin/dashboard?source=pwa',
    id: isDedicatedSubdomain ? '/admin-portal-subdomain' : '/admin/dashboard',
    scope: isDedicatedSubdomain ? '/' : '/admin',
    display: 'standalone',
    display_override: ['standalone', 'window-controls-overlay'],
    background_color: '#FFFFFF',
    theme_color: '#1D4ED8',
    orientation: 'portrait',
    categories: ['business', 'productivity'],
    icons: [
      {
        src: '/pwa-icons/admin-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-icons/admin-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-icons/admin-maskable-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/pwa-icons/admin-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'Approval Queue',
        short_name: 'Approvals',
        description: 'Review pending listings, ads & submissions',
        url: '/admin/approvals?source=pwa_shortcut',
        icons: [{ src: '/pwa-icons/admin-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Listings Directory',
        short_name: 'Listings',
        description: 'Manage businesses & real estate ads',
        url: '/admin/listings?source=pwa_shortcut',
        icons: [{ src: '/pwa-icons/admin-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'News & Blog CMS',
        short_name: 'News CMS',
        description: 'WordPress News & Local Guides editor',
        url: '/admin/news?source=pwa_shortcut',
        icons: [{ src: '/pwa-icons/admin-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Franchise Network',
        short_name: 'Franchises',
        description: 'Multi-tenant territories & staff',
        url: '/admin/franchise?source=pwa_shortcut',
        icons: [{ src: '/pwa-icons/admin-192.png', sizes: '192x192', type: 'image/png' }],
      },
    ],
  }

  return NextResponse.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'no-cache, max-age=0',
    },
  })
}
