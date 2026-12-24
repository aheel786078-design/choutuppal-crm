export type AppFlavor = 'public' | 'admin' | 'crm' | 'dashboard'

/**
 * Resolves which standalone PWA app a request hostname belongs to.
 * Supports custom subdomains (admin.*, crm.*, my.*, dashboard.*, merchant.*)
 * or explicit environment host overrides (NEXT_PUBLIC_ADMIN_HOST, etc.).
 * Note: Intentionally avoids loose substring matches like `*crm*` so
 * project domains such as `choutuppal-crm.vercel.app` stay on `public`.
 */
export function detectAppFlavorFromHost(rawHost?: string | null): AppFlavor {
  if (!rawHost) return 'public'
  const host = rawHost.split(',')[0].trim().toLowerCase().replace(/:\d+$/, '')
  if (!host) return 'public'

  const envAdmin = process.env.NEXT_PUBLIC_ADMIN_HOST?.trim().toLowerCase()
  const envCrm = process.env.NEXT_PUBLIC_CRM_HOST?.trim().toLowerCase()
  const envDash = process.env.NEXT_PUBLIC_DASHBOARD_HOST?.trim().toLowerCase()

  if (envAdmin && host === envAdmin) return 'admin'
  if (envCrm && host === envCrm) return 'crm'
  if (envDash && host === envDash) return 'dashboard'

  if (host.startsWith('admin.') || host.startsWith('choutuppal-admin.')) return 'admin'
  if (host.startsWith('crm.') || host.startsWith('inbox.') || host.startsWith('crm-choutuppal.')) return 'crm'
  if (
    host.startsWith('my.') ||
    host.startsWith('dashboard.') ||
    host.startsWith('merchant.') ||
    host.startsWith('my-choutuppal.')
  ) {
    return 'dashboard'
  }

  return 'public'
}

export function detectAppFlavor(pathname?: string | null, host?: string | null): AppFlavor {
  const fromHost = detectAppFlavorFromHost(host)
  if (fromHost !== 'public') return fromHost
  if (!pathname) return 'public'
  if (pathname.startsWith('/crm')) return 'crm'
  if (pathname.startsWith('/admin')) return 'admin'
  if (pathname.startsWith('/dashboard')) return 'dashboard'
  return 'public'
}

export const APP_PWA_CONFIG: Record<
  AppFlavor,
  {
    title: string
    shortName: string
    badge: string
    subtitle: string
    icon192: string
    icon512: string
    defaultEntryPath: string
    themeColor: string
  }
> = {
  public: {
    title: 'చౌటుప్పల్ యాప్',
    shortName: 'Choutuppal App',
    badge: 'ఆఫీషియల్',
    subtitle: 'మొబైల్‌లో ఇన్‌స్టాల్ చేసుకోండి • వేగంగా పనిచేస్తుంది',
    icon192: '/icon-192.png',
    icon512: '/icon-512.png',
    defaultEntryPath: '/',
    themeColor: '#094AA8',
  },
  admin: {
    title: 'Choutuppal Admin',
    shortName: 'Choutuppal Admin',
    badge: 'Admin App',
    subtitle: 'Standalone Admin Portal • Approvals, Directory & CMS',
    icon192: '/pwa-icons/admin-192.png',
    icon512: '/pwa-icons/admin-512.png',
    defaultEntryPath: '/admin/dashboard',
    themeColor: '#1D4ED8',
  },
  crm: {
    title: 'Choutuppal CRM',
    shortName: 'Choutuppal CRM',
    badge: 'CRM Inbox',
    subtitle: 'WhatsApp-style Mobile CRM • Live Inbox, Leads & Flows',
    icon192: '/pwa-icons/crm-192.png',
    icon512: '/pwa-icons/crm-512.png',
    defaultEntryPath: '/crm/inbox',
    themeColor: '#075E54',
  },
  dashboard: {
    title: 'My Choutuppal',
    shortName: 'My Choutuppal',
    badge: 'Merchant App',
    subtitle: 'My Business Dashboard • Listings, Leads & 24h Stories',
    icon192: '/pwa-icons/dashboard-192.png',
    icon512: '/pwa-icons/dashboard-512.png',
    defaultEntryPath: '/dashboard',
    themeColor: '#094AA8',
  },
}
