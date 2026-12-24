import { buildScopedServiceWorkerResponse } from '@/lib/sw-factory'

export const dynamic = 'force-static'

export async function GET() {
  return buildScopedServiceWorkerResponse('dashboard', '/pwa-icons/dashboard-192.png')
}
