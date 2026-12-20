import { AdminDataStore, ShortItem } from './types'
import { FLAGSHIP_TERRITORY_ID, saveStore } from './store'
import { getSupabaseAdminClient } from './supabase'

const DEFAULT_IG_USERNAME = 'choutuppalapp'
const DEFAULT_IG_THUMB =
  'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800&auto=format&fit=crop&q=80'
const DEFAULT_SYNC_INTERVAL_MS = 5 * 60 * 1000 // 5 minutes

export function getEffectiveInstagramConfig(store: AdminDataStore) {
  const settings = store.settings || ({} as AdminDataStore['settings'])
  const username =
    (settings.instagramUsername || process.env.INSTAGRAM_USERNAME || DEFAULT_IG_USERNAME)
      .replace(/^@+/, '')
      .trim() || DEFAULT_IG_USERNAME
  const userId = (settings.instagramUserId || process.env.INSTAGRAM_USER_ID || '').trim()
  const token = (settings.instagramAccessToken || process.env.INSTAGRAM_ACCESS_TOKEN || '').trim()
  const autoSync = settings.instagramAutoSync !== false
  return {
    username,
    userId,
    token,
    autoSync,
    lastSyncedAt: settings.instagramLastSyncedAt,
    syncError: settings.instagramSyncError,
  }
}

export async function restoreInstagramSettingsFromSupabase(store: AdminDataStore): Promise<void> {
  const hasToken = Boolean(store.settings?.instagramAccessToken || process.env.INSTAGRAM_ACCESS_TOKEN)
  if (hasToken) return

  const supabase = getSupabaseAdminClient()
  if (!supabase) return

  try {
    const { data: t } = await supabase
      .from('territories')
      .select('branding')
      .eq('id', FLAGSHIP_TERRITORY_ID)
      .single()

    const ig = t?.branding?.instagramSettings
    if (ig && typeof ig === 'object') {
      if (!store.settings) store.settings = {} as AdminDataStore['settings']
      if (ig.instagramUsername) store.settings.instagramUsername = ig.instagramUsername
      if (ig.instagramUserId) store.settings.instagramUserId = ig.instagramUserId
      if (ig.instagramAccessToken) store.settings.instagramAccessToken = ig.instagramAccessToken
      if (typeof ig.instagramAutoSync === 'boolean') store.settings.instagramAutoSync = ig.instagramAutoSync
      if (ig.instagramLastSyncedAt) store.settings.instagramLastSyncedAt = ig.instagramLastSyncedAt
      if (ig.instagramSyncError) store.settings.instagramSyncError = ig.instagramSyncError
      saveStore(store)
    }
  } catch (err) {
    console.warn('[Instagram Sync] Failed to restore settings from Supabase:', err)
  }
}

export async function persistInstagramSettingsToSupabase(store: AdminDataStore): Promise<void> {
  const supabase = getSupabaseAdminClient()
  if (!supabase || !store.settings) return

  try {
    const { data: t } = await supabase
      .from('territories')
      .select('branding')
      .eq('id', FLAGSHIP_TERRITORY_ID)
      .single()

    const updatedBranding = {
      ...(t?.branding || {}),
      instagramSettings: {
        instagramUsername: store.settings.instagramUsername || DEFAULT_IG_USERNAME,
        instagramUserId: store.settings.instagramUserId || '',
        instagramAccessToken: store.settings.instagramAccessToken || '',
        instagramAutoSync: store.settings.instagramAutoSync !== false,
        instagramLastSyncedAt: store.settings.instagramLastSyncedAt || '',
        instagramSyncError: store.settings.instagramSyncError || '',
      },
    }

    await supabase
      .from('territories')
      .update({ branding: updatedBranding })
      .eq('id', FLAGSHIP_TERRITORY_ID)
  } catch (err) {
    console.warn('[Instagram Sync] Failed to persist settings to Supabase:', err)
  }
}

function extractCaptionTitleAndTags(caption?: string, username = DEFAULT_IG_USERNAME): { title: string; tags: string[] } {
  const raw = (caption || '').trim()
  const hashtags = Array.from(raw.matchAll(/#([\p{L}\p{N}_]+)/gu)).map((m) => m[1]).slice(0, 4)
  const cleanFirstLine = raw
    .split(/\r?\n/)[0]
    .replace(/#[\p{L}\p{N}_]+/gu, '')
    .trim()
  const title = cleanFirstLine
    ? cleanFirstLine.slice(0, 120)
    : `Reel by @${username}`
  return {
    title,
    tags: hashtags.length > 0 ? hashtags : ['Instagram', 'Reels', username],
  }
}

export async function fetchInstagramReelsFromMeta(params: {
  token: string
  userId?: string
  username?: string
}): Promise<ShortItem[]> {
  const { token, userId, username = DEFAULT_IG_USERNAME } = params
  if (!token) {
    throw new Error('Instagram Access Token is not configured')
  }

  const fields = 'id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,username'
  // IG* tokens use Instagram Login endpoint (graph.instagram.com); EAA* Meta Page tokens use graph.facebook.com/{igUserId}
  const useInstagramHost = token.startsWith('IG') || !userId
  const baseHost = useInstagramHost ? 'https://graph.instagram.com' : 'https://graph.facebook.com'
  const targetId = userId || 'me'
  const url = `${baseHost}/v21.0/${encodeURIComponent(targetId)}/media?fields=${encodeURIComponent(fields)}&limit=25&access_token=${encodeURIComponent(token)}`

  const res = await fetch(url, { cache: 'no-store' })
  const data = await res.json()

  if (!res.ok || data.error) {
    const msg = data?.error?.message || `Instagram Graph API responded with HTTP ${res.status}`
    throw new Error(msg)
  }

  const rawItems: any[] = Array.isArray(data.data) ? data.data : []
  const reels = rawItems.filter(
    (item) =>
      item.media_product_type === 'REELS' ||
      item.media_type === 'VIDEO'
  )

  return reels
    .filter((item) => Boolean(item.media_url || item.permalink))
    .map((item) => {
      const handle = (item.username || username || DEFAULT_IG_USERNAME).replace(/^@+/, '')
      const { title, tags } = extractCaptionTitleAndTags(item.caption, handle)
      const videoUrl = item.media_url || item.permalink
      const thumbnailUrl = item.thumbnail_url || DEFAULT_IG_THUMB
      return {
        id: `ig_${item.id}`,
        externalId: String(item.id),
        title,
        videoUrl,
        permalink: item.permalink || videoUrl,
        thumbnailUrl,
        tags,
        territoryId: FLAGSHIP_TERRITORY_ID,
        views: 0,
        isActive: true,
        platform: 'INSTAGRAM',
        source: 'instagram_sync',
        username: handle,
        createdAt: item.timestamp || new Date().toISOString(),
      }
    })
}

export async function syncInstagramReels(
  store: AdminDataStore,
  options: { force?: boolean; maxAgeMs?: number } = {}
): Promise<{
  synced: boolean
  syncedCount: number
  totalReels: number
  error?: string
}> {
  const { force = false, maxAgeMs = DEFAULT_SYNC_INTERVAL_MS } = options
  const cfg = getEffectiveInstagramConfig(store)

  if (!cfg.token) {
    return { synced: false, syncedCount: 0, totalReels: 0 }
  }

  if (!force) {
    if (!cfg.autoSync) {
      return { synced: false, syncedCount: 0, totalReels: 0 }
    }
    if (cfg.lastSyncedAt) {
      const elapsed = Date.now() - new Date(cfg.lastSyncedAt).getTime()
      if (!Number.isNaN(elapsed) && elapsed >= 0 && elapsed < maxAgeMs) {
        return { synced: false, syncedCount: 0, totalReels: 0 }
      }
    }
  }

  try {
    const fetchedReels = await fetchInstagramReelsFromMeta({
      token: cfg.token,
      userId: cfg.userId,
      username: cfg.username,
    })

    if (!store.shorts) store.shorts = []

    const existingByKey = new Map<string, ShortItem>()
    for (const s of store.shorts) {
      if (s.externalId) existingByKey.set(`ext:${s.externalId}`, s)
      if (s.permalink) existingByKey.set(`link:${s.permalink}`, s)
      existingByKey.set(`id:${s.id}`, s)
    }

    const syncedIds = new Set<string>()
    const mergedSynced: ShortItem[] = fetchedReels.map((reel) => {
      const existing =
        existingByKey.get(`ext:${reel.externalId}`) ||
        (reel.permalink ? existingByKey.get(`link:${reel.permalink}`) : undefined) ||
        existingByKey.get(`id:${reel.id}`)

      const id = existing?.id || reel.id
      syncedIds.add(id)

      return {
        ...reel,
        id,
        views: existing?.views ?? reel.views,
        isActive: existing?.isActive !== undefined ? existing.isActive : true,
      }
    })

    // Keep manual shorts untouched; replace previously synced Instagram shorts with fresh Graph API list
    const manualShorts = store.shorts.filter(
      (s) => s.source !== 'instagram_sync' && !s.id.startsWith('ig_') && !syncedIds.has(s.id)
    )

    store.shorts = [...mergedSynced, ...manualShorts].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )

    if (!store.settings) store.settings = {} as AdminDataStore['settings']
    store.settings.instagramLastSyncedAt = new Date().toISOString()
    store.settings.instagramSyncError = ''

    saveStore(store)
    await persistInstagramSettingsToSupabase(store)

    return {
      synced: true,
      syncedCount: mergedSynced.length,
      totalReels: store.shorts.length,
    }
  } catch (err: any) {
    const errMsg = err?.message || 'Instagram sync failed'
    if (!store.settings) store.settings = {} as AdminDataStore['settings']
    store.settings.instagramSyncError = errMsg
    saveStore(store)
    return {
      synced: false,
      syncedCount: 0,
      totalReels: (store.shorts || []).length,
      error: errMsg,
    }
  }
}
