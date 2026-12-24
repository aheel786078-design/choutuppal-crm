import { NextResponse } from 'next/server'

export const dynamic = 'force-static'

export async function GET() {
  const manifest = {
    name: 'Choutuppal My Business Dashboard',
    short_name: 'My Choutuppal',
    description: 'Standalone User & Merchant Dashboard — Track Listing Views, WhatsApp Leads & 24h Offer Stories.',
    start_url: '/dashboard?source=pwa',
    id: '/dashboard',
    scope: '/dashboard',
    display: 'standalone',
    display_override: ['standalone', 'window-controls-overlay'],
    background_color: '#F8FAFC',
    theme_color: '#094AA8',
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
        name: 'My Overview',
        short_name: 'Overview',
        description: 'View profile views & WhatsApp leads',
        url: '/dashboard?tab=overview&source=pwa_shortcut',
        icons: [{ src: '/icon-192.png', sizes: '192x192' }],
      },
      {
        name: 'My Listings',
        short_name: 'Listings',
        description: 'Manage your shops & property ads',
        url: '/dashboard?tab=listings&source=pwa_shortcut',
        icons: [{ src: '/icon-192.png', sizes: '192x192' }],
      },
      {
        name: 'Stories & Offers',
        short_name: 'Stories',
        description: 'Check story likes, comments & shares',
        url: '/dashboard?tab=stories&source=pwa_shortcut',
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
