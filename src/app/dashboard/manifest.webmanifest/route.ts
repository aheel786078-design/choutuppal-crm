import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { detectAppFlavorFromHost } from '@/lib/pwa-apps'

export const dynamic = 'force-dynamic'

export async function GET() {
  const reqHeaders = await headers()
  const hostFlavor = detectAppFlavorFromHost(reqHeaders.get('host'))
  const isDedicatedSubdomain = hostFlavor === 'dashboard'

  const manifest = {
    name: 'Choutuppal My Business Dashboard',
    short_name: 'My Choutuppal',
    description: 'Standalone User & Merchant Dashboard — Track Listing Views, WhatsApp Leads & 24h Offer Stories.',
    start_url: isDedicatedSubdomain ? '/?source=pwa' : '/dashboard?source=pwa',
    id: isDedicatedSubdomain ? '/merchant-app-subdomain' : '/dashboard',
    scope: isDedicatedSubdomain ? '/' : '/dashboard',
    display: 'standalone',
    display_override: ['standalone', 'window-controls-overlay'],
    background_color: '#FFFFFF',
    theme_color: '#094AA8',
    orientation: 'portrait',
    categories: ['business', 'productivity'],
    icons: [
      {
        src: '/pwa-icons/dashboard-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-icons/dashboard-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-icons/dashboard-maskable-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/pwa-icons/dashboard-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      {
        name: 'My Overview',
        short_name: 'Overview',
        description: 'View profile views & WhatsApp leads',
        url: '/dashboard?tab=overview&source=pwa_shortcut',
        icons: [{ src: '/pwa-icons/dashboard-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'My Listings',
        short_name: 'Listings',
        description: 'Manage your shops & property ads',
        url: '/dashboard?tab=listings&source=pwa_shortcut',
        icons: [{ src: '/pwa-icons/dashboard-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Stories & Offers',
        short_name: 'Stories',
        description: 'Check story likes, comments & shares',
        url: '/dashboard?tab=stories&source=pwa_shortcut',
        icons: [{ src: '/pwa-icons/dashboard-192.png', sizes: '192x192', type: 'image/png' }],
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
