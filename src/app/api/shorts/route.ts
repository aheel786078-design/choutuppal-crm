import { NextResponse } from 'next/server'
import { loadStore, FLAGSHIP_TERRITORY_ID } from '@/lib/store'
import {
  getEffectiveInstagramConfig,
  restoreInstagramSettingsFromSupabase,
  syncInstagramReels,
} from '@/lib/instagram-reels'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  try {
    const store = loadStore()
    await restoreInstagramSettingsFromSupabase(store)

    // Auto-sync latest Instagram Reels if Meta Graph API token is configured (cached 5 mins)
    await syncInstagramReels(store, { force: false })

    const { searchParams } = new URL(req.url)
    const territoryParam = searchParams.get('territoryId')

    let shorts = (store.shorts || []).filter((s) => s.isActive !== false)
    if (territoryParam && territoryParam !== 'all') {
      shorts = shorts.filter((s) => (s.territoryId || FLAGSHIP_TERRITORY_ID) === territoryParam)
    }

    const igCfg = getEffectiveInstagramConfig(store)

    return NextResponse.json({
      ok: true,
      success: true,
      shorts,
      instagram: {
        username: igCfg.username,
        connected: Boolean(igCfg.token),
        autoSync: igCfg.autoSync,
        lastSyncedAt: igCfg.lastSyncedAt || null,
      },
    })
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, success: false, error: err?.message || 'Failed to fetch shorts' },
      { status: 500 }
    )
  }
}
