import { NextResponse } from 'next/server'
import { loadStore, saveStore, FLAGSHIP_TERRITORY_ID } from '@/lib/store'
import { normalizeNewsItem, slugifyPost, estimateReadingTime } from '@/lib/blog-utils'
import { pickTopicNewsImage } from '@/lib/news-images'
import { persistEditorialToSupabase } from '@/lib/editorial-automation'
import { restoreSocialSettingsFromSupabase, syndicatePublishedContent } from '@/lib/social-syndication'
import { fetchWithTimeout } from '@/lib/fetch-with-timeout'
import { getClientIp, rateLimit, rateLimitExceededResponse } from '@/lib/rate-limit'
import { withTelemetry } from '@/lib/telemetry'
import { logger } from '@/lib/logger'

export const dynamic = 'force-dynamic'

async function resolveTelegramPhotoUrl(fileId: string, botToken: string): Promise<string | null> {
  if (!fileId || !botToken) return null
  try {
    const res = await fetchWithTimeout(
      `https://api.telegram.org/bot${botToken}/getFile?file_id=${encodeURIComponent(fileId)}`,
      { cache: 'no-store' },
      5000
    )
    const data = await res.json().catch(() => ({}))
    const filePath = data?.result?.file_path
    if (!res.ok || !filePath) return null
    return `https://api.telegram.org/file/bot${botToken}/${filePath}`
  } catch {
    return null
  }
}

export async function POST(req: Request) {
  return withTelemetry('/api/webhooks/telegram', req, async () => {
    try {
      const rl = await rateLimit(`webhook:telegram:${getClientIp(req)}`, 40, 60)
      if (!rl.allowed) return rateLimitExceededResponse(rl)

      const store = loadStore()
      await restoreSocialSettingsFromSupabase(store)
      const s = store.settings || ({} as any)

      const expectedSecret = (s.telegramWebhookSecret || process.env.TELEGRAM_WEBHOOK_SECRET || '').trim()
      if (expectedSecret) {
        const providedSecret = req.headers.get('x-telegram-bot-api-secret-token')?.trim()
        if (providedSecret !== expectedSecret) {
          return NextResponse.json({ success: false, error: 'Unauthorized Telegram webhook secret' }, { status: 401 })
        }
      }

      const update = await req.json().catch(() => ({}))
      const post = update.channel_post || update.message
      if (!post) {
        return NextResponse.json({ success: true, ignored: true, reason: 'No channel_post payload' })
      }

      // Optional channel allowlist check (by @username or numeric chat id)
      const configuredChannel = (s.telegramChannelUsername || process.env.TELEGRAM_CHANNEL_USERNAME || '')
        .trim()
        .replace(/^@+/, '')
        .toLowerCase()

      if (configuredChannel) {
        const incomingUsername = String(post.chat?.username || '').toLowerCase()
        const incomingChatId = String(post.chat?.id || '')
        if (incomingUsername !== configuredChannel && incomingChatId !== configuredChannel) {
          return NextResponse.json({
            success: true,
            ignored: true,
            reason: `Message chat "${incomingUsername || incomingChatId}" does not match configured channel`,
          })
        }
      }

      const rawText = String(post.caption || post.text || '').trim()
      if (!rawText) {
        return NextResponse.json({ success: true, ignored: true, reason: 'Empty message text' })
      }

      // Split first line as headline, remaining lines as summary/content
      const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
      const headline = (lines[0] || rawText).slice(0, 140)
      const bodyText = lines.slice(1).join('\n') || rawText

      // Pick photo if attached (highest resolution photo in array)
      const botToken = (s.telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || '').trim()
      let coverImage: string | null = null
      if (Array.isArray(post.photo) && post.photo.length > 0 && botToken) {
        const largest = post.photo[post.photo.length - 1]
        if (largest?.file_id) {
          coverImage = await resolveTelegramPhotoUrl(largest.file_id, botToken)
        }
      }

      if (!coverImage) {
        coverImage = pickTopicNewsImage({
          title: headline,
          summary: bodyText,
          category: 'Choutuppal Updates',
          id: `tg_${post.message_id || Date.now()}`,
        })
      }

      const shouldAutoPublish = s.telegramAutoPublishToSite !== false
      const slugBase = slugifyPost(headline) || `telegram-update-${Date.now().toString(36)}`
      const duplicateSlug = (store.news || []).some((n) => n.slug === slugBase)
      const finalSlug = duplicateSlug ? `${slugBase}-${Date.now().toString(36).slice(-4)}` : slugBase

      const newsItem = normalizeNewsItem({
        id: `news_tg_${post.message_id || Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        slug: finalSlug,
        postType: 'news',
        status: shouldAutoPublish ? 'published' : 'draft',
        isPublished: shouldAutoPublish,
        title: headline,
        summary: bodyText.slice(0, 280),
        content: bodyText
          .split('\n')
          .map((p) => `<p>${p}</p>`)
          .join('\n'),
        coverImage,
        category: 'Local News',
        authorName: post.chat?.title || 'Choutuppal Telegram Channel',
        authorRole: 'Telegram Auto-Sync',
        tags: ['Choutuppal', 'Telegram', 'Local Update'],
        readingTimeMinutes: estimateReadingTime(bodyText),
        automationSource: 'telegram_channel',
        territoryId: FLAGSHIP_TERRITORY_ID,
        createdAt: new Date().toISOString(),
        publishedAt: new Date().toISOString(),
      })

      if (!Array.isArray(store.news)) store.news = []
      store.news.unshift(newsItem)
      saveStore(store)
      await persistEditorialToSupabase(store)

      // Zero-Risk Multi-Channel Syndicate: FB Page + Instagram + 1-Tap WhatsApp Channel Ready Card
      const syndication = await syndicatePublishedContent(
        {
          contentType: 'telegram',
          title: newsItem.title,
          summary: newsItem.summary,
          url: `https://choutuppal.in/news/${newsItem.slug}`,
          imageUrl: newsItem.coverImage,
          tags: newsItem.tags,
          territoryId: FLAGSHIP_TERRITORY_ID,
        },
        store,
        { force: true }
      )

      logger.info('telegram.webhook_processed', {
        messageId: post.message_id,
        newsId: newsItem.id,
        published: shouldAutoPublish,
        syndication,
      })

      return NextResponse.json({
        success: true,
        newsId: newsItem.id,
        url: `https://choutuppal.in/news/${newsItem.slug}`,
        syndication,
      })
    } catch (err: any) {
      logger.error('telegram.webhook_error', { error: err?.message })
      return NextResponse.json({ success: false, error: err?.message || 'Telegram webhook failed' }, { status: 500 })
    }
  })
}
