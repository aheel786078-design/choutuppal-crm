import { loadStore, saveStore, FLAGSHIP_TERRITORY_ID } from './store'
import { getSupabaseAdminClient } from './supabase'
import { fetchWithTimeout } from './fetch-with-timeout'
import { getCircuitBreaker, CircuitOpenError } from './circuit-breaker'
import type { Listing } from './types'

export interface WhatsAppSendOptions {
  toPhone: string
  messageText: string
  imageUrl?: string
  mediaUrl?: string
  mediaType?: 'image' | 'video' | 'document'
  buttons?: Array<{ id: string; title: string }>
  listSections?: Array<{
    title: string
    rows: Array<{ id: string; title: string; description?: string }>
  }>
  listButtonText?: string
  footerText?: string
  territoryId?: string
  contactName?: string
  contacts?: Array<{
    name: { formatted_name: string; first_name?: string; last_name?: string }
    phones?: Array<{ phone: string; type: string; wa_id?: string }>
    urls?: Array<{ url: string; type: string }>
    org?: { company?: string }
    emails?: Array<{ email: string; type: string }>
    addresses?: Array<{
      city?: string
      state?: string
      zip?: string
      country?: string
      country_code?: string
      street?: string
      type?: string
    }>
  }>
}

export interface WhatsAppDispatchResult {
  ok: boolean
  error?: string
  providerDelivered?: boolean
  notice?: string
  messageId?: string
  providerMessageId?: string
}

/**
 * Safely slices a string by Unicode characters (code points) up to maxChars,
 * avoiding truncation mid-surrogate pair or mid-character sequence.
 */
export function safeSliceChars(str: string | undefined | null, maxChars: number): string {
  if (!str) return ''
  return Array.from(str).slice(0, maxChars).join('')
}

/**
 * Helper to validate if a Meta token is real and not a dummy placeholder.
 */
export function isRealMetaToken(t?: string | null): boolean {
  if (!t) return false
  const s = t.trim()
  if (s.length < 25) return false
  if (s.includes('your-meta-') || s.includes('placeholder') || s.includes('example') || s.includes('system-user-token')) return false
  return true
}

/**
 * Helper to validate if a WhatsApp Phone Number ID is numeric and real.
 */
export function isRealPhoneNumberId(id?: string | null): boolean {
  if (!id) return false
  const s = id.trim()
  if (s.length < 5) return false
  if (s.includes('your-meta-') || s.includes('placeholder') || s.includes('example')) return false
  return /^\d+$/.test(s)
}

/**
 * Normalizes phone number to E.164 digits for Meta WhatsApp Cloud API (e.g. 919494348175).
 */
export function normalizeWhatsAppRecipientPhone(rawPhone: string): string {
  let digits = (rawPhone || '').replace(/\D/g, '')
  if (digits.startsWith('0')) digits = digits.slice(1)
  if (digits.length === 10) {
    digits = `91${digits}`
  }
  return digits
}

/**
 * Format and dispatch listing as a Rich WhatsApp Media Card with Photo & Call Action
 */
export async function sendListingWhatsAppCard(
  toPhone: string,
  listing: Listing,
  existingStore?: any
): Promise<WhatsAppDispatchResult> {
  const caption =
    `📸 *${listing.title}*\n` +
    `📍 ${listing.address}\n\n` +
    `సేవలు (Services):\n` +
    `• ${listing.description.slice(0, 160)}\n` +
    (listing.price ? `• ధర / రేటు: ${listing.price}\n` : '') +
    `\n📞 ${listing.phone}\n` +
    `💬 వాట్సాప్ చాట్: https://wa.me/91${(listing.whatsapp || listing.phone).replace(/\D/g, '')}\n` +
    `(స్థితి: ✅ అందుబాటులో ఉంది)\n\n` +
    `💡 మీ షాప్ లేదా సర్వీస్ ప్రమోషన్ వీడియోల కోసం 9441348175 ను సంప్రదించండి.\n` +
    `🌐 https://choutuppal.in/business/${listing.slug}`

  const rawImage = listing.coverImage || listing.gallery?.[0] || undefined
  const absoluteImageUrl = rawImage
    ? rawImage.startsWith('http://') || rawImage.startsWith('https://')
      ? rawImage
      : `https://choutuppal.in${rawImage.startsWith('/') ? '' : '/'}${rawImage}`
    : undefined

  return sendWhatsAppFlowMessage({
    toPhone: normalizeWhatsAppRecipientPhone(toPhone),
    messageText: caption,
    imageUrl: absoluteImageUrl,
    contactName: listing.title,
    territoryId: listing.territoryId || 'territory_choutuppal',
  }, existingStore)
}

/**
 * Pure builder function for compliant Meta WhatsApp Cloud API JSON payloads.
 * Strictly enforces Meta length limits, button counts, and HTTPS media URL validation.
 */
export function buildWhatsAppPayload(options: WhatsAppSendOptions, cleanPhone: string): any {
  const payload: any = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: cleanPhone,
  }

  // 0. Native Contact vCard Message
  if (options.contacts && options.contacts.length > 0) {
    payload.type = 'contacts'
    payload.contacts = options.contacts
    return payload
  }

  // 1. Interactive Buttons (up to 3 buttons)
  if (options.buttons && options.buttons.length > 0) {
    payload.type = 'interactive'
    payload.interactive = {
      type: 'button',
      body: { text: safeSliceChars(options.messageText, 1024) },
      action: {
        buttons: options.buttons.slice(0, 3).map((b) => ({
          type: 'reply',
          reply: {
            id: b.id,
            title: safeSliceChars(b.title, 20),
          },
        })),
      },
    }

    const rawImg = options.imageUrl || options.mediaUrl
    if (rawImg && typeof rawImg === 'string' && rawImg.trim()) {
      let cleanImg = rawImg.trim()
      if (!cleanImg.startsWith('http://') && !cleanImg.startsWith('https://')) {
        cleanImg = `https://choutuppal.in${cleanImg.startsWith('/') ? '' : '/'}${cleanImg}`
      }
      payload.interactive.header = {
        type: 'image',
        image: { link: cleanImg },
      }
    }
    if (options.footerText) {
      payload.interactive.footer = { text: safeSliceChars(options.footerText, 60) }
    }
  }
  // 2. Interactive List (4 to 10 rows)
  else if (options.listSections && options.listSections.length > 0) {
    payload.type = 'interactive'
    payload.interactive = {
      type: 'list',
      body: { text: safeSliceChars(options.messageText, 1024) },
      action: {
        button: safeSliceChars(options.listButtonText || 'Select Option', 20),
        sections: options.listSections.map((s) => ({
          title: safeSliceChars(s.title, 24),
          rows: s.rows.map((r) => ({
            id: r.id,
            title: safeSliceChars(r.title, 24),
            description: r.description ? safeSliceChars(r.description, 72) : undefined,
          })),
        })),
      },
    }
    if (options.footerText) {
      payload.interactive.footer = { text: safeSliceChars(options.footerText, 60) }
    }
  }
  // 3. Media Message with Image, Video, or Document
  else if (options.mediaUrl || options.imageUrl) {
    const mediaUrl = options.mediaUrl || options.imageUrl || ''
    const hasValidUrl = /^https:\/\//i.test(mediaUrl)
    if (hasValidUrl) {
      if (options.mediaType === 'video' || /\.(mp4|mov|avi|webm)(\?.*)?$/i.test(mediaUrl)) {
        payload.type = 'video'
        payload.video = {
          link: mediaUrl,
          caption: safeSliceChars(options.messageText, 1024),
        }
      } else if (options.mediaType === 'document' || /\.(pdf|doc|docx|csv|xlsx)(\?.*)?$/i.test(mediaUrl)) {
        payload.type = 'document'
        payload.document = {
          link: mediaUrl,
          caption: safeSliceChars(options.messageText, 1024),
          filename: mediaUrl.split('/').pop()?.split('?')[0] || 'document.pdf',
        }
      } else {
        payload.type = 'image'
        payload.image = {
          link: mediaUrl,
          caption: safeSliceChars(options.messageText, 1024),
        }
      }
    } else {
      payload.type = 'text'
      payload.text = { body: safeSliceChars(options.messageText, 4096) }
    }
  }
  // 4. Plain Text Message
  else {
    payload.type = 'text'
    payload.text = { body: safeSliceChars(options.messageText, 4096) }
  }

  return payload
}

export function buildWhatsAppCloudApiPayload(params: {
  to?: string
  toPhone?: string
  text?: string
  messageText?: string
  mediaUrl?: string
  imageUrl?: string
  mediaType?: 'image' | 'video' | 'document'
  buttons?: Array<{ id: string; title: string }>
  listSections?: any[]
  listButtonText?: string
  footerText?: string
}): any {
  const cleanPhone = normalizeWhatsAppRecipientPhone(params.to || params.toPhone || '')
  const opts: WhatsAppSendOptions = {
    toPhone: cleanPhone,
    messageText: params.text || params.messageText || '',
    mediaUrl: params.mediaUrl,
    imageUrl: params.imageUrl,
    mediaType: params.mediaType,
    buttons: params.buttons,
    listSections: params.listSections,
    listButtonText: params.listButtonText,
    footerText: params.footerText,
  }
  return buildWhatsAppPayload(opts, cleanPhone)
}

/**
 * Dispatches a flow message via WhatsApp Cloud API or logs to sandbox inbox.
 * Enforces honest delivery reporting: if Meta credentials are not configured,
 * stores the message locally in CRM inbox without falsely claiming external provider delivery.
 */
export async function sendWhatsAppFlowMessage(
  options: WhatsAppSendOptions,
  existingStore?: any
): Promise<WhatsAppDispatchResult> {
  const store = existingStore || loadStore()
  const cleanPhone = normalizeWhatsAppRecipientPhone(options.toPhone)
  const territoryId = options.territoryId || FLAGSHIP_TERRITORY_ID

  let token = isRealMetaToken(store.settings?.whatsappToken)
    ? store.settings.whatsappToken
    : isRealMetaToken(process.env.WHATSAPP_TOKEN)
    ? process.env.WHATSAPP_TOKEN
    : undefined

  let phoneId = isRealPhoneNumberId(store.settings?.whatsappPhoneNumberId)
    ? store.settings.whatsappPhoneNumberId
    : isRealPhoneNumberId(process.env.WHATSAPP_PHONE_NUMBER_ID)
    ? process.env.WHATSAPP_PHONE_NUMBER_ID
    : undefined

  const supabase = getSupabaseAdminClient()

  // Fallback to Supabase persistent branding if credentials are not valid Meta credentials
  if ((!token || !phoneId) && supabase) {
    try {
      const targetId = territoryId || FLAGSHIP_TERRITORY_ID
      const { data: t } = await supabase.from('territories').select('branding').eq('id', targetId).single()
      if (t?.branding?.whatsappSettings) {
        const ws = t.branding.whatsappSettings
        if (!token && isRealMetaToken(ws.whatsappToken)) {
          token = ws.whatsappToken
          if (store.settings) store.settings.whatsappToken = token
        }
        if (!phoneId && isRealPhoneNumberId(ws.whatsappPhoneNumberId)) {
          phoneId = ws.whatsappPhoneNumberId
          if (store.settings) store.settings.whatsappPhoneNumberId = phoneId
        }
      }

      if ((!token || !phoneId) && targetId !== FLAGSHIP_TERRITORY_ID) {
        const { data: flagT } = await supabase.from('territories').select('branding').eq('id', FLAGSHIP_TERRITORY_ID).single()
        if (flagT?.branding?.whatsappSettings) {
          const ws = flagT.branding.whatsappSettings
          if (!token && isRealMetaToken(ws.whatsappToken)) {
            token = ws.whatsappToken
            if (store.settings) store.settings.whatsappToken = token
          }
          if (!phoneId && isRealPhoneNumberId(ws.whatsappPhoneNumberId)) {
            phoneId = ws.whatsappPhoneNumberId
            if (store.settings) store.settings.whatsappPhoneNumberId = phoneId
          }
        }
      }
    } catch (syncErr) {
      console.warn('[WhatsApp Cloud API] Supabase credentials sync error:', syncErr)
    }
  }

  let providerDelivered = false
  let msgStatus: 'sent' | 'delivered' | 'failed' = 'sent'
  let dispatchError: string | undefined
  let metaMessageId: string | undefined

  if (token && phoneId) {
    const whatsappBreaker = getCircuitBreaker('meta-whatsapp-cloud-api', { failureThreshold: 4, cooldownMs: 30_000 })
    try {
      const url = `https://graph.facebook.com/v21.0/${phoneId}/messages`
      const payload = buildWhatsAppPayload(options, cleanPhone)

      const res = await whatsappBreaker.execute(async () => {
        let attemptRes = await fetchWithTimeout(
          url,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
          },
          8000
        )

        // If dispatch failed with image header, retry without image as text/interactive fallback
        const hasImage = Boolean(options.imageUrl || options.mediaUrl)
        if (!attemptRes.ok && hasImage) {
          const fallbackOptions = { ...options, imageUrl: undefined, mediaUrl: undefined }
          const fallbackPayload = buildWhatsAppPayload(fallbackOptions, cleanPhone)
          const fallbackRes = await fetchWithTimeout(
            url,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(fallbackPayload),
            },
            8000
          )
          if (fallbackRes.ok) {
            attemptRes = fallbackRes
          }
        }

        if (attemptRes.status >= 500) {
          throw new Error(`Meta WhatsApp API upstream HTTP ${attemptRes.status}`)
        }
        return attemptRes
      })

      if (res.ok) {
        providerDelivered = true
        msgStatus = 'sent'
        const resData = await res.json().catch(() => ({}))
        metaMessageId = resData?.messages?.[0]?.id
      } else {
        const errData = await res.json().catch(() => ({}))
        providerDelivered = false
        msgStatus = 'failed'
        dispatchError = errData?.error?.message || `WhatsApp Meta API error (${res.status})`
      }
    } catch (apiErr: any) {
      providerDelivered = false
      msgStatus = 'failed'
      dispatchError =
        apiErr instanceof CircuitOpenError
          ? apiErr.message
          : apiErr?.message || 'WhatsApp Meta API network call failed'
    }
  } else {
    // Sandbox mode: credentials not configured. Save locally without falsely claiming external delivery.
    providerDelivered = false
    msgStatus = 'sent'
  }

  const generatedMsgId = `msg_out_${Date.now()}`

  // Log message to admin store with honest delivery status
  store.messages.unshift({
    id: generatedMsgId,
    providerMessageId: metaMessageId,
    phone: cleanPhone,
    contactName: options.contactName,
    direction: 'outbound',
    messageText: options.messageText,
    imageUrl: options.imageUrl,
    territoryId,
    status: msgStatus,
    errorDetails: dispatchError,
    createdAt: new Date().toISOString(),
  })

  if (!existingStore) {
    saveStore(store)
  }

  // Also persist to Supabase whatsapp_messages table
  if (supabase) {
    try {
      await supabase.from('whatsapp_messages').insert({
        id: generatedMsgId,
        provider_message_id: metaMessageId || null,
        territory_id: territoryId,
        contact_name: options.contactName || null,
        phone: cleanPhone,
        direction: 'OUTBOUND',
        sender: 'system',
        text: options.messageText || '(Media Message)',
        message_text: options.messageText || '(Media Message)',
        message_type: options.imageUrl ? 'image' : 'text',
        media_url: options.imageUrl || options.mediaUrl || null,
        status: msgStatus,
        metadata: dispatchError ? { errorDetails: dispatchError } : {},
        timestamp: new Date().toISOString(),
      })
    } catch (sbMsgErr) {
      console.warn('[WhatsApp Cloud API] Supabase message insert error:', sbMsgErr)
    }
  }

  if (dispatchError) {
    return { ok: false, error: dispatchError, providerDelivered: false, messageId: generatedMsgId, providerMessageId: metaMessageId }
  }

  return {
    ok: true,
    providerDelivered,
    messageId: generatedMsgId,
    providerMessageId: metaMessageId,
    notice: providerDelivered
      ? 'Delivered via Meta WhatsApp Cloud API'
      : 'Saved locally in CRM inbox (WhatsApp provider credentials not configured)',
  }
}

/**
 * Marks an incoming WhatsApp message as read on Meta Cloud API (blue ticks).
 */
export async function markWhatsAppMessageAsRead(messageId: string): Promise<boolean> {
  if (!messageId || !messageId.startsWith('wamid.')) return false
  const store = loadStore()
  let token = isRealMetaToken(store.settings?.whatsappToken)
    ? store.settings.whatsappToken
    : isRealMetaToken(process.env.WHATSAPP_TOKEN)
    ? process.env.WHATSAPP_TOKEN
    : undefined

  let phoneId = isRealPhoneNumberId(store.settings?.whatsappPhoneNumberId)
    ? store.settings.whatsappPhoneNumberId
    : isRealPhoneNumberId(process.env.WHATSAPP_PHONE_NUMBER_ID)
    ? process.env.WHATSAPP_PHONE_NUMBER_ID
    : undefined

  const supabase = getSupabaseAdminClient()
  if ((!token || !phoneId) && supabase) {
    try {
      const { data: t } = await supabase.from('territories').select('branding').eq('id', FLAGSHIP_TERRITORY_ID).single()
      if (t?.branding?.whatsappSettings) {
        if (!token && isRealMetaToken(t.branding.whatsappSettings.whatsappToken)) {
          token = t.branding.whatsappSettings.whatsappToken
        }
        if (!phoneId && isRealPhoneNumberId(t.branding.whatsappSettings.whatsappPhoneNumberId)) {
          phoneId = t.branding.whatsappSettings.whatsappPhoneNumberId
        }
      }
    } catch {}
  }

  if (!token || !phoneId) return false

  try {
    const res = await fetchWithTimeout(
      `https://graph.facebook.com/v21.0/${phoneId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          status: 'read',
          message_id: messageId,
        }),
      },
      5000
    )
    return res.ok
  } catch {
    return false
  }
}
