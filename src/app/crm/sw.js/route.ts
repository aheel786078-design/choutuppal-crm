import { buildScopedServiceWorkerResponse } from '@/lib/sw-factory'

export const dynamic = 'force-static'

export async function GET() {
  return buildScopedServiceWorkerResponse('crm', '/pwa-icons/crm-192.png')
}
