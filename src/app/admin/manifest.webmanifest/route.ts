import { NextResponse } from 'next/server'

export const dynamic = 'force-static'

export async function GET() {
  const manifest = {
    name: 'Choutuppal Admin Portal',
    short_name: 'Choutuppal Admin',
    description: 'Standalone Admin Portal — Manage Listings, Approval Queue, Franchises, News/Blog CMS & Settings.',
    start_url: '/admin/dashboard?source=pwa',
    id: '/admin/dashboard',
    scope: '/admin',
    display: 'standalone',
    display_override: ['standalone', 'window-controls-overlay'],
    background_color: '#F8FAFC',
    theme_color: '#1D4ED8',
    orientation: 'portrait',
    categories: ['business', 'productivity'],
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-maskable-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon-maskable-512.png',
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
        icons: [{ src: '/icon-192.png', sizes: '192x192' }],
      },
      {
        name: 'Listings Directory',
        short_name: 'Listings',
        description: 'Manage businesses & real estate ads',
        url: '/admin/listings?source=pwa_shortcut',
        icons: [{ src: '/icon-192.png', sizes: '192x192' }],
      },
      {
        name: 'News & Blog CMS',
        short_name: 'News CMS',
        description: 'WordPress News & Local Guides editor',
        url: '/admin/news?source=pwa_shortcut',
        icons: [{ src: '/icon-192.png', sizes: '192x192' }],
      },
      {
        name: 'Franchise Network',
        short_name: 'Franchises',
        description: 'Multi-tenant territories & staff',
        url: '/admin/franchise?source=pwa_shortcut',
        icons: [{ src: '/icon-192.png', sizes: '192x192' }],
      },
    ],
  }

  return NextResponse.json(manifest, {
    headers: {
      'Content-Type': 'application/manifest+json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
