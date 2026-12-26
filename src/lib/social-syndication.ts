import { loadStore, saveStore, FLAGSHIP_TERRITORY_ID } from './store'
import { getSupabaseAdminClient } from './supabase'
import { fetchWithTimeout } from './fetch-with-timeout'
import { getCircuitBreaker } from './circuit-breaker'
import { sendWhatsAppFlowMessage } from './whatsapp-cloud-api'
import { logger } from './logger'
import { cacheDel } from './redis-cache'
import type { AdminDataStore, Listing, NewsItem } from './types'

export type SyndicationContentType = 'news' | 'blog' | 'listing' | 'telegram'

export interface SyndicationPayload {
  contentType: SyndicationContentType
  title: string
  summary?: string
  url: string
  imageUrl?: string
  tags?: string[]
  territoryId?: string
}

export interface SyndicationResult {
  skipped?: boolean
  reason?: string
  fbStatus: string
  igStatus: string
  waStatus: string
}

function toAbsoluteUrl(url?: string): string {
  if (!url || !url.trim()) return 'https://choutuppal.in/assets/choutuppal-app-banner.jpg'
  const clean = url.trim()
  if (clean.startsWith('https://')) return clean
  if (clean.startsWith('http://')) return clean.replace(/^http:\/\//i, 'https://')
  if (clean.startsWith('/')) return `https://choutuppal.in${clean}`
  return 'https://choutuppal.in/assets/choutuppal-app-banner.jpg'
}

export async function restoreSocialSettingsFromSupabase(store: AdminDataStore): Promise<void> {
  const supabase = getSupabaseAdminClient()
  if (!supabase) return
  try {
    const { data: t } = await supabase
      .from('territories')
      .select('branding')
      .eq('id', FLAGSHIP_TERRITORY_ID)
      .single()

    const ss = t?.branding?.socialSyndication
    if (!ss || typeof ss !== 'object') return
    if (!store.settings) store.settings = {} as AdminDataStore['settings']

    const keys: Array<keyof AdminDataStore['settings']> = [
      'socialAutoPublishEnabled',
      'socialAutoPublishNews',
      'socialAutoPublishBlogs',
      'socialAutoPublishListings',
      'facebookPageId',
      'facebookPageAccessToken',
      'instagramPublishEnabled',
      'whatsappChannelForwardEnabled',
      'whatsappForwardPhone',
      'telegramBotToken',
      'telegramChannelUsername',
      'telegramAutoPublishToSite',
      'telegramWebhookSecret',
    ]

    let changed = false
    for (const k of keys) {
      if (store.settings[k] === undefined && ss[k] !== undefined) {
        ;(store.settings as any)[k] = ss[k]
        changed = true
      }
    }
    if (Array.isArray(ss.socialPublishLogs) && (!store.settings.socialPublishLogs || store.settings.socialPublishLogs.length === 0)) {
      store.settings.socialPublishLogs = ss.socialPublishLogs
      changed = true
    }
    if (changed) saveStore(store)
  } catch (err: any) {
    logger.warn('social.restore_supabase_error', { error: err?.message })
  }
}

export async function persistSocialSettingsToSupabase(store: AdminDataStore): Promise<void> {
  const supabase = getSupabaseAdminClient()
  if (!supabase || !store.settings) return
  try {
    const { data: t } = await supabase
      .from('territories')
      .select('branding')
      .eq('id', FLAGSHIP_TERRITORY_ID)
      .single()

    const s = store.settings
    const updatedBranding = {
      ...(t?.branding || {}),
      socialSyndication: {
        socialAutoPublishEnabled: Boolean(s.socialAutoPublishEnabled),
        socialAutoPublishNews: s.socialAutoPublishNews !== false,
        socialAutoPublishBlogs: s.socialAutoPublishBlogs !== false,
        socialAutoPublishListings: s.socialAutoPublishListings !== false,
        facebookPageId: s.facebookPageId || '',
        facebookPageAccessToken: s.facebookPageAccessToken || '',
        instagramPublishEnabled: Boolean(s.instagramPublishEnabled),
        whatsappChannelForwardEnabled: s.whatsappChannelForwardEnabled !== false,
        whatsappForwardPhone: s.whatsappForwardPhone || '',
        telegramBotToken: s.telegramBotToken || '',
        telegramChannelUsername: s.telegramChannelUsername || '',
        telegramAutoPublishToSite: s.telegramAutoPublishToSite !== false,
        telegramWebhookSecret: s.telegramWebhookSecret || '',
        socialPublishLogs: (s.socialPublishLogs || []).slice(0, 30),
      },
    }

    await supabase
      .from('territories')
      .update({ branding: updatedBranding })
      .eq('id', FLAGSHIP_TERRITORY_ID)
  } catch (err: any) {
    logger.warn('social.persist_supabase_error', { error: err?.message })
  }
}

function buildSocialCaption(payload: SyndicationPayload): string {
  const icon =
    payload.contentType === 'listing'
      ? '🏪'
      : payload.contentType === 'blog'
        ? '📖'
        : '📰'
  const cleanSummary = (payload.summary || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 260)

  const tagSet = new Set<string>(['#Choutuppal', '#ChoutuppalApp', '#Telangana'])
  for (const t of payload.tags || []) {
    const clean = String(t).replace(/[^a-zA-Z0-9\u0C00-\u0C7F]/g, '')
    if (clean && tagSet.size < 8) tagSet.add(`#${clean}`)
  }

  return [
    `${icon} *${payload.title}*`,
    cleanSummary ? `\n${cleanSummary}` : '',
    `\n🔗 పూర్తి వివరాలు / చదవండి:\n${payload.url}`,
    `\n${Array.from(tagSet).join(' ')}`,
  ]
    .filter(Boolean)
    .join('\n')
}

async function publishToFacebookPage(
  pageId: string,
  token: string,
  caption: string,
  imageUrl: string,
  link: string
): Promise<string> {
  const breaker = getCircuitBreaker('meta-facebook-page', { failureThreshold: 4, cooldownMs: 60_000 })
  try {
    return await breaker.execute(async () => {
      const endpoint = imageUrl
        ? `https://graph.facebook.com/v21.0/${pageId}/photos`
        : `https://graph.facebook.com/v21.0/${pageId}/feed`

      const body = imageUrl
        ? { url: imageUrl, caption: caption.replace(/\*/g, ''), access_token: token }
        : { message: caption.replace(/\*/g, ''), link, access_token: token }

      const res = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        },
        9000
      )
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        if (res.status >= 500) throw new Error(data?.error?.message || `FB HTTP ${res.status}`)
        return `error: ${data?.error?.message || res.status}`
      }
      return `published:${data.post_id || data.id || 'ok'}`
    })
  } catch (err: any) {
    return `error: ${err?.message || 'FB network failure'}`
  }
}

async function publishToInstagramFeed(
  igUserId: string,
  token: string,
  caption: string,
  imageUrl: string
): Promise<string> {
  const breaker = getCircuitBreaker('meta-instagram-publish', { failureThreshold: 4, cooldownMs: 60_000 })
  try {
    return await breaker.execute(async () => {
      // Step 1: Create media container
      const createRes = await fetchWithTimeout(
        `https://graph.facebook.com/v21.0/${igUserId}/media`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image_url: imageUrl,
            caption: caption.replace(/\*/g, ''),
            access_token: token,
          }),
        },
        9000
      )
      const createData = await createRes.json().catch(() => ({}))
      if (!createRes.ok || !createData?.id) {
        if (createRes.status >= 500) throw new Error(createData?.error?.message || `IG HTTP ${createRes.status}`)
        return `error: ${createData?.error?.message || createRes.status}`
      }

      // Step 2: Publish container
      const pubRes = await fetchWithTimeout(
        `https://graph.facebook.com/v21.0/${igUserId}/media_publish`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            creation_id: createData.id,
            access_token: token,
          }),
        },
        9000
      )
      const pubData = await pubRes.json().catch(() => ({}))
      if (!pubRes.ok) {
        if (pubRes.status >= 500) throw new Error(pubData?.error?.message || `IG publish HTTP ${pubRes.status}`)
        return `error: ${pubData?.error?.message || pubRes.status}`
      }
      return `published:${pubData.id || createData.id}`
    })
  } catch (err: any) {
    return `error: ${err?.message || 'IG network failure'}`
  }
}

export async function syndicatePublishedContent(
  payload: SyndicationPayload,
  existingStore?: AdminDataStore,
  options: { force?: boolean } = {}
): Promise<SyndicationResult> {
  const store = existingStore || loadStore()
  await restoreSocialSettingsFromSupabase(store)

  const s = store.settings || ({} as AdminDataStore['settings'])
  if (!options.force) {
    if (!s.socialAutoPublishEnabled) {
      return { skipped: true, reason: 'social_disabled', fbStatus: 'skipped', igStatus: 'skipped', waStatus: 'skipped' }
    }
    if (payload.contentType === 'news' && s.socialAutoPublishNews === false) {
      return { skipped: true, reason: 'news_disabled', fbStatus: 'skipped', igStatus: 'skipped', waStatus: 'skipped' }
    }
    if (payload.contentType === 'blog' && s.socialAutoPublishBlogs === false) {
      return { skipped: true, reason: 'blogs_disabled', fbStatus: 'skipped', igStatus: 'skipped', waStatus: 'skipped' }
    }
    if (payload.contentType === 'listing' && s.socialAutoPublishListings === false) {
      return { skipped: true, reason: 'listings_disabled', fbStatus: 'skipped', igStatus: 'skipped', waStatus: 'skipped' }
    }
  }

  const imageUrl = toAbsoluteUrl(payload.imageUrl)
  const caption = buildSocialCaption(payload)

  // 1. Facebook Page Auto-Publish (Official Graph API)
  const fbPageId = (s.facebookPageId || process.env.FACEBOOK_PAGE_ID || '').trim()
  const fbToken = (s.facebookPageAccessToken || process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '').trim()
  let fbStatus = 'not_configured'
  if (fbPageId && fbToken) {
    fbStatus = await publishToFacebookPage(fbPageId, fbToken, caption, imageUrl, payload.url)
  }

  // 2. Instagram Business Feed Auto-Publish (Official Graph API)
  const igUserId = (s.instagramUserId || process.env.INSTAGRAM_USER_ID || '').trim()
  const igToken = (
    s.instagramAccessToken ||
    process.env.INSTAGRAM_ACCESS_TOKEN ||
    fbToken ||
    ''
  ).trim()
  let igStatus = 'not_configured'
  if (s.instagramPublishEnabled && igUserId && igToken) {
    igStatus = await publishToInstagramFeed(igUserId, igToken, caption, imageUrl)
  } else if (!s.instagramPublishEnabled) {
    igStatus = 'disabled'
  }

  // 3. Zero-Risk WhatsApp Channel 1-Tap Ready-to-Forward Card (Official Cloud API to Admin phone)
  const waForwardPhone = (
    s.whatsappForwardPhone ||
    process.env.WHATSAPP_FORWARD_PHONE ||
    '9441348175'
  ).replace(/\D/g, '')

  let waStatus = 'disabled'
  if (s.whatsappChannelForwardEnabled !== false && waForwardPhone.length >= 10) {
    const channelMessage =
      `📢 *WhatsApp Channel లో Forward చేయడానికి రెడీ పోస్ట్:*\n\n` +
      `${caption}`

    const res = await sendWhatsAppFlowMessage(
      {
        toPhone: waForwardPhone,
        contactName: 'Admin Channel Forward Desk',
        messageText: channelMessage,
        imageUrl,
        territoryId: payload.territoryId || FLAGSHIP_TERRITORY_ID,
      },
      store
    )
    waStatus = res.providerDelivered
      ? `sent_to_${waForwardPhone}`
      : res.ok
        ? `queued_local_${waForwardPhone}`
        : `error: ${res.error || 'failed'}`
  }

  // Record bounded history (last 30 items)
  if (!store.settings) store.settings = {} as AdminDataStore['settings']
  if (!Array.isArray(store.settings.socialPublishLogs)) store.settings.socialPublishLogs = []
  store.settings.socialPublishLogs.unshift({
    id: `soc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    contentType: payload.contentType,
    title: payload.title.slice(0, 120),
    url: payload.url,
    fbStatus,
    igStatus,
    waStatus,
    createdAt: new Date().toISOString(),
  })
  store.settings.socialPublishLogs = store.settings.socialPublishLogs.slice(0, 30)

  saveStore(store)
  await persistSocialSettingsToSupabase(store)
  await cacheDel('home:page_data:')

  logger.info('social.syndication_completed', {
    contentType: payload.contentType,
    title: payload.title,
    fbStatus,
    igStatus,
    waStatus,
  })

  return { fbStatus, igStatus, waStatus }
}

export function buildNewsSyndicationPayload(item: NewsItem): SyndicationPayload {
  const isBlog = item.postType === 'blog'
  return {
    contentType: isBlog ? 'blog' : 'news',
    title: item.title,
    summary: item.summary,
    url: `https://choutuppal.in/${isBlog ? 'blog' : 'news'}/${item.slug || item.id}`,
    imageUrl: item.coverImage,
    tags: item.tags,
    territoryId: item.territoryId || FLAGSHIP_TERRITORY_ID,
  }
}

export function buildListingSyndicationPayload(listing: Listing): SyndicationPayload {
  return {
    contentType: 'listing',
    title: listing.title,
    summary: `${listing.categoryName || 'Business'} • ${listing.address || 'Choutuppal'} — ${listing.description || ''}`,
    url: `https://choutuppal.in/business/${listing.slug || listing.id}`,
    imageUrl: listing.coverImage,
    tags: [listing.categoryName || 'Business', listing.villageName || 'Choutuppal'],
    territoryId: listing.territoryId || FLAGSHIP_TERRITORY_ID,
  }
}
