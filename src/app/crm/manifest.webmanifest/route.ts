import { NextResponse } from 'next/server'

export const dynamic = 'force-static'

export async function GET() {
  const manifest = {
    name: 'Choutuppal WhatsApp CRM',
    short_name: 'Choutuppal CRM',
    description: 'Standalone mobile WhatsApp CRM — Live Team Inbox, Leads, Follow-ups, Templates & Flows.',
    start_url: '/crm/dashboard?source=pwa',
    id: '/crm/dashboard',
    scope: '/crm',
    display: 'standalone',
    display_override: ['standalone', 'window-controls-overlay'],
    background_color: '#F8FAFC',
    theme_color: '#059669',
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
        name: 'WhatsApp Live Inbox',
        short_name: 'Inbox',
        description: 'Open live two-way customer WhatsApp chat',
        url: '/crm/inbox?source=pwa_shortcut',
        icons: [{ src: '/icon-192.png', sizes: '192x192' }],
      },
      {
        name: 'Follow-ups & Call Tasks',
        short_name: 'Tasks',
        description: 'View pending lead callbacks & reminders',
        url: '/crm/tasks?source=pwa_shortcut',
        icons: [{ src: '/icon-192.png', sizes: '192x192' }],
      },
      {
        name: 'Contacts & Leads',
        short_name: 'Leads',
        description: 'Manage CRM leads & segments',
        url: '/crm/contacts?source=pwa_shortcut',
        icons: [{ src: '/icon-192.png', sizes: '192x192' }],
      },
      {
        name: 'Flows Builder',
        short_name: 'Flows',
        description: '1-Click WhatsApp automation flows',
        url: '/crm/flows?source=pwa_shortcut',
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
