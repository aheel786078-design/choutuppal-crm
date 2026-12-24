import { buildScopedServiceWorkerResponse } from '@/lib/sw-factory'

export const dynamic = 'force-static'

export async function GET() {
  return buildScopedServiceWorkerResponse('admin', '/pwa-icons/admin-192.png')
}
