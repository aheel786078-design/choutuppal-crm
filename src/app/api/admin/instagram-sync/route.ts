import { NextResponse } from 'next/server'
import { loadStore, saveStore, logAuditEvent, FLAGSHIP_TERRITORY_ID } from '@/lib/store'
import { requireAuth } from '@/lib/auth-server'
import {
  getEffectiveInstagramConfig,
  persistInstagramSettingsToSupabase,
  restoreInstagramSettingsFromSupabase,
  syncInstagramReels,
} from '@/lib/instagram-reels'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const auth = await requireAuth(req)
    if (auth.errorResponse) return auth.errorResponse

    const body = await req.json().catch(() => ({}))
    const store = loadStore()
    await restoreInstagramSettingsFromSupabase(store)

    if (!store.settings) {
      store.settings = {
        whatsappToken: '',
        whatsappPhoneNumberId: '',
        whatsappVerifyToken: 'choutuppal_verify_token',
        syncListingsToCrmFlow: true,
        autoSendListingPhotoInChat: true,
      }
    }

    if (typeof body.instagramUsername === 'string' && body.instagramUsername.trim()) {
      store.settings.instagramUsername = body.instagramUsername.trim().replace(/^@+/, '')
    }
    if (typeof body.instagramUserId === 'string') {
      store.settings.instagramUserId = body.instagramUserId.trim()
    }
    if (
      typeof body.instagramAccessToken === 'string' &&
      body.instagramAccessToken.trim() &&
      !body.instagramAccessToken.includes('...') &&
      !body.instagramAccessToken.startsWith('****')
    ) {
      store.settings.instagramAccessToken = body.instagramAccessToken.trim()
    }
    if (typeof body.instagramAutoSync === 'boolean') {
      store.settings.instagramAutoSync = body.instagramAutoSync
    }

    saveStore(store)
    await persistInstagramSettingsToSupabase(store)

    const cfg = getEffectiveInstagramConfig(store)
    if (!cfg.token) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Instagram Access Token is not configured yet. Please add your Meta/Instagram Access Token in Admin Settings -> Instagram Reels Auto-Sync.',
        },
        { status: 400 }
      )
    }

    const result = await syncInstagramReels(store, { force: true })

    if (result.error) {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          username: cfg.username,
        },
        { status: 502 }
      )
    }

    logAuditEvent({
      actorId: auth.user.userId,
      actorName: auth.user.phone,
      actorRole: auth.user.role,
      territoryId: FLAGSHIP_TERRITORY_ID,
      action: 'INSTAGRAM_REELS_SYNCED',
      details: `Synced ${result.syncedCount} Instagram Reels from @${cfg.username}.`,
    })

    return NextResponse.json({
      success: true,
      syncedCount: result.syncedCount,
      totalReels: result.totalReels,
      username: cfg.username,
      lastSyncedAt: store.settings.instagramLastSyncedAt,
      shorts: store.shorts || [],
      message: `Synced ${result.syncedCount} Reels from @${cfg.username}.`,
    })
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Instagram sync failed' },
      { status: 500 }
    )
  }
}
