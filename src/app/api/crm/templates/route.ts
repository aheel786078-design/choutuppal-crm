import { NextResponse } from 'next/server'
import { loadStore, saveStore, FLAGSHIP_TERRITORY_ID } from '@/lib/store'
import { requireAuth, requireTerritoryAccess } from '@/lib/auth-server'
import type { CRMTemplate } from '@/lib/types'

export const dynamic = 'force-dynamic'

const DEFAULT_TEMPLATES: CRMTemplate[] = [
  {
    id: 'tpl_welcome_te',
    name: 'Choutuppal Welcome & Enquiry Reply',
    category: 'WELCOME',
    language: 'bilingual',
    body: 'నమస్కారం {{name}} గారు! చౌటుప్పల్ యాప్‌కు స్వాగతం 🙏\nమీరు {{business}} గురించి అడిగిన వివరాలు ఇక్కడ ఉన్నాయి.\nమరిన్ని వివరాలకు ఈ నంబర్‌కు రిప్లై ఇవ్వండి లేదా https://choutuppal.in చూడండి.',
    variables: ['name', 'business'],
    usageCount: 24,
    territoryId: FLAGSHIP_TERRITORY_ID,
    createdAt: '2026-12-01T09:00:00.000Z',
  },
  {
    id: 'tpl_realestate_visit',
    name: 'NH-65 Plot Site Visit Confirmation',
    category: 'REAL_ESTATE',
    language: 'bilingual',
    body: 'హలో {{name}} గారు! NH-65 చౌటుప్పల్ సమీపంలో DTCP/HMDA అప్రూవ్డ్ ఓపెన్ ప్లాట్ల సైట్ విజిట్ బుక్ చేయబడింది.\n📍 లొకేషన్ పిన్ & లేఅవుట్ బ్రోచర్ ఇక్కడ అటాచ్ చేయబడింది.\nసమయం: {{time}} • సంప్రదించండి: 9494348175',
    variables: ['name', 'time'],
    usageCount: 18,
    territoryId: FLAGSHIP_TERRITORY_ID,
    createdAt: '2026-12-02T09:00:00.000Z',
  },
  {
    id: 'tpl_followup_24h',
    name: '24-Hour Friendly Lead Follow-up',
    category: 'FOLLOW_UP',
    language: 'te',
    body: 'నమస్కారం {{name}} గారు, నిన్న మీరు చౌటుప్పల్ యాప్‌లో చేసిన ఎంక్వైరీ గురించి ఫాలో-అప్ చేస్తున్నాము.\nమీకు ఇంకా ఏదైనా సహాయం లేదా కొటేషన్ కావాలా? దయచేసి YES అని రిప్లై ఇవ్వండి.',
    variables: ['name'],
    usageCount: 31,
    territoryId: FLAGSHIP_TERRITORY_ID,
    createdAt: '2026-12-03T09:00:00.000Z',
  },
  {
    id: 'tpl_featured_offer',
    name: 'Business Featured Listing Upgrade Offer',
    category: 'OFFER',
    language: 'bilingual',
    body: 'హాయ్ {{name}} గారు! మీ {{business}} షాప్ చౌటుప్పల్ యాప్‌లో ఎక్కువ కస్టమర్లకు కనిపించేలా Featured Badge + WhatsApp Bot Top Position ఆఫర్ అందుబాటులో ఉంది.\nప్రారంభ ధర కేవలం ₹299/నెల! ఆసక్తి ఉంటే UPGRADE అని రిప్లై ఇవ్వండి.',
    variables: ['name', 'business'],
    usageCount: 14,
    territoryId: FLAGSHIP_TERRITORY_ID,
    createdAt: '2026-12-04T09:00:00.000Z',
  },
  {
    id: 'tpl_payment_reminder',
    name: 'Subscription / Invoice Payment Link',
    category: 'PAYMENT',
    language: 'en',
    body: 'Hi {{name}}, thank you for partnering with Choutuppal App!\nYour plan renewal for {{business}} (Amount: ₹{{amount}}) is ready.\nComplete payment safely here: https://choutuppal.in/dashboard',
    variables: ['name', 'business', 'amount'],
    usageCount: 9,
    territoryId: FLAGSHIP_TERRITORY_ID,
    createdAt: '2026-12-05T09:00:00.000Z',
  },
]

function extractVariables(body: string): string[] {
  const matches = body.match(/\{\{([a-zA-Z0-9_.]+)\}\}/g) || []
  return Array.from(new Set(matches.map((m) => m.slice(2, -2).trim())))
}

export async function GET(req: Request) {
  const auth = await requireAuth(req)
  if (auth.errorResponse) return auth.errorResponse

  const store = loadStore()
  if (!Array.isArray(store.crmTemplates) || store.crmTemplates.length === 0) {
    store.crmTemplates = [...DEFAULT_TEMPLATES]
    saveStore(store)
  }

  const isSuper = auth.user.role === 'SUPER_ADMIN' || auth.user.role === 'PLATFORM_OPERATOR'
  const templates = (store.crmTemplates || []).filter(
    (t) => isSuper || (t.territoryId || FLAGSHIP_TERRITORY_ID) === auth.user.territoryId
  )

  return NextResponse.json({ success: true, templates })
}

export async function POST(req: Request) {
  try {
    const auth = await requireAuth(req)
    if (auth.errorResponse) return auth.errorResponse

    const body = await req.json().catch(() => ({}))
    const action = String(body.action || 'create')

    const store = loadStore()
    if (!Array.isArray(store.crmTemplates) || store.crmTemplates.length === 0) {
      store.crmTemplates = [...DEFAULT_TEMPLATES]
    }

    if (action === 'use') {
      const id = String(body.id || '')
      const tpl = store.crmTemplates.find((t) => t.id === id)
      if (tpl) {
        tpl.usageCount = (tpl.usageCount || 0) + 1
        saveStore(store)
      }
      return NextResponse.json({ success: true, template: tpl })
    }

    if (action === 'delete') {
      const id = String(body.id || '')
      const existing = store.crmTemplates.find((t) => t.id === id)
      if (!existing) {
        return NextResponse.json({ success: false, error: 'Template not found' }, { status: 404 })
      }
      const access = await requireTerritoryAccess(req, existing.territoryId || FLAGSHIP_TERRITORY_ID)
      if (access.errorResponse) return access.errorResponse

      store.crmTemplates = store.crmTemplates.filter((t) => t.id !== id)
      saveStore(store)
      return NextResponse.json({ success: true, message: 'Template deleted' })
    }

    const name = String(body.name || '').trim()
    const tplBody = String(body.body || '').trim()
    if (!name || !tplBody) {
      return NextResponse.json(
        { success: false, error: 'Template name and message body are required' },
        { status: 400 }
      )
    }

    const territoryId =
      auth.user.role === 'SUPER_ADMIN' || auth.user.role === 'PLATFORM_OPERATOR'
        ? body.territoryId || auth.user.territoryId || FLAGSHIP_TERRITORY_ID
        : auth.user.territoryId

    if (action === 'update' && body.id) {
      const idx = store.crmTemplates.findIndex((t) => t.id === body.id)
      if (idx === -1) {
        return NextResponse.json({ success: false, error: 'Template not found' }, { status: 404 })
      }
      store.crmTemplates[idx] = {
        ...store.crmTemplates[idx],
        name,
        category: body.category || store.crmTemplates[idx].category,
        language: body.language || store.crmTemplates[idx].language,
        body: tplBody,
        variables: extractVariables(tplBody),
        updatedAt: new Date().toISOString(),
      }
      saveStore(store)
      return NextResponse.json({ success: true, template: store.crmTemplates[idx] })
    }

    const created: CRMTemplate = {
      id: `tpl_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      category: ['WELCOME', 'FOLLOW_UP', 'OFFER', 'PAYMENT', 'REAL_ESTATE', 'SUPPORT'].includes(body.category)
        ? body.category
        : 'FOLLOW_UP',
      language: ['te', 'en', 'bilingual'].includes(body.language) ? body.language : 'bilingual',
      body: tplBody,
      variables: extractVariables(tplBody),
      usageCount: 0,
      territoryId,
      createdAt: new Date().toISOString(),
    }

    store.crmTemplates.unshift(created)
    saveStore(store)
    return NextResponse.json({ success: true, template: created })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
