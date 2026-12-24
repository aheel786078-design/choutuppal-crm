import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { detectAppFlavorFromHost } from '@/lib/pwa-apps'

export const dynamic = 'force-dynamic'

export async function GET() {
  const reqHeaders = await headers()
  const hostFlavor = detectAppFlavorFromHost(reqHeaders.get('host'))
  const isDedicatedSubdomain = hostFlavor === 'crm'

  const manifest = {
    name: 'Choutuppal WhatsApp CRM',
    short_name: 'Choutuppal CRM',
    description: 'Standalone mobile WhatsApp CRM — Live Team Inbox, Leads, Follow-ups, Templates & Flows.',
    start_url: isDedicatedSubdomain ? '/?source=pwa' : '/crm/inbox?source=pwa',
    id: isDedicatedSubdomain ? '/crm-app-subdomain' : '/crm/inbox',
    scope: isDedicatedSubdomain ? '/' : '/crm',
    display: 'standalone',
    display_override: ['standalone', 'window-controls-overlay'],
    background_color: '#FFFFFF',
    theme_color: '#008069',
    orientation: 'portrait',
    categories: ['business', 'productivity'],
    icons: [
      {
        src: '/pwa-icons/crm-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-icons/crm-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-icons/crm-maskable-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/pwa-icons/crm-maskable-512.png',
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
        icons: [{ src: '/pwa-icons/crm-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'CRM Overview',
        short_name: 'Dashboard',
        description: 'Lead stats, KPIs & team overview',
        url: '/crm/dashboard?source=pwa_shortcut',
        icons: [{ src: '/pwa-icons/crm-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Contacts & Leads',
        short_name: 'Leads',
        description: 'Manage CRM leads & segments',
        url: '/crm/contacts?source=pwa_shortcut',
        icons: [{ src: '/pwa-icons/crm-192.png', sizes: '192x192', type: 'image/png' }],
      },
      {
        name: 'Flows Builder',
        short_name: 'Flows',
        description: '1-Click WhatsApp automation flows',
        url: '/crm/flows?source=pwa_shortcut',
        icons: [{ src: '/pwa-icons/crm-192.png', sizes: '192x192', type: 'image/png' }],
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
