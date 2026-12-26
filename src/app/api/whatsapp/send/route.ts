import { NextResponse } from 'next/server'
import { loadStore } from '@/lib/store'
import { sendListingWhatsAppCard } from '@/lib/whatsapp-cloud-api'
import { requireAuth, requireTerritoryAccess } from '@/lib/auth-server'
import { getClientIp, rateLimit, rateLimitExceededResponse } from '@/lib/rate-limit'
import { runIdempotent } from '@/lib/idempotency'
import { withTelemetry } from '@/lib/telemetry'

export async function POST(req: Request) {
  return withTelemetry('/api/whatsapp/send', req, async () => {
    try {
      const auth = await requireAuth(req)
      if (auth.errorResponse) return auth.errorResponse

      const rl = await rateLimit(`wa:send:${auth.user.userId}:${getClientIp(req)}`, 30, 60)
      if (!rl.allowed) return rateLimitExceededResponse(rl)

      const body = await req.json()
      const { phone, listingId } = body
      const idempotencyKey = req.headers.get('idempotency-key') || body.idempotencyKey

      if (!phone) {
        return NextResponse.json({ success: false, error: 'Recipient phone number is required' }, { status: 400 })
      }

      const cleanPhone = phone.replace(/\D/g, '')
      if (cleanPhone.length < 10) {
        return NextResponse.json({ success: false, error: 'Invalid phone number format' }, { status: 400 })
      }

      const store = loadStore()
      const listing = store.listings.find((l) => l.id === listingId) || store.listings[0]

      if (!listing) {
        return NextResponse.json({ success: false, error: 'No listing available to dispatch' }, { status: 404 })
      }

      const listingTerritoryId = listing.territoryId || 'territory_choutuppal'
      const access = await requireTerritoryAccess(req, listingTerritoryId)
      if (access.errorResponse) return access.errorResponse

      const { deduplicated, data: result } = await runIdempotent(
        `wa_send:${cleanPhone}:${listing.id}`,
        idempotencyKey,
        300,
        async () => sendListingWhatsAppCard(cleanPhone, listing)
      )

      if (!result.ok) {
        return NextResponse.json(
          {
            success: false,
            error: result.error || 'Failed to dispatch WhatsApp message to provider',
            providerDelivered: false,
          },
          { status: 502 }
        )
      }

      return NextResponse.json({
        success: true,
        idempotent: deduplicated,
        message: result.providerDelivered
          ? `Listing card with photo successfully sent to ${cleanPhone}`
          : `Listing card saved locally for ${cleanPhone} (WhatsApp provider not configured)`,
        providerDelivered: result.providerDelivered,
        listingTitle: listing.title,
      })
    } catch (err: any) {
      return NextResponse.json({ success: false, error: err.message }, { status: 500 })
    }
  })
}
