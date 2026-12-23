import type { NewsItem } from './types'
import { pickTopicNewsImage } from './news-images'

export const BLOG_CATEGORIES = [
  'Local News',
  'Real Estate & NH-65',
  'Business & Economy',
  'Municipality & Infra',
  'Education & Jobs',
  'Health & Emergency',
  'Events & Culture',
  'Local Guides',
] as const

export const SUGGESTED_BLOG_TAGS = [
  'Choutuppal',
  'NH-65',
  'Real Estate',
  'Local Business',
  'Municipality',
  'WhatsApp CRM',
  'Emergency Services',
  'Telugu Guide',
  'Yadadri Bhuvanagiri',
] as const

export interface TocHeading {
  id: string
  text: string
  level: 2 | 3
}

export function slugifyPost(input: string): string {
  const ascii = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')

  if (ascii && ascii.length >= 3) return ascii.slice(0, 80)
  return `post-${Date.now().toString(36)}`
}

export function stripHtmlTags(input: string): string {
  return (input || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim()
}

export function estimateReadingTime(content: string): number {
  const words = stripHtmlTags(content).split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.ceil(words / 180))
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function inlineMarkdownToHtml(line: string): string {
  let out = escapeHtml(line)
  // Bold **text**
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  // Italic *text*
  out = out.replace(/(^|[^*])\*(?!\s)(.+?)(?<!\s)\*/g, '$1<em>$2</em>')
  // Inline code `code`
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>')
  // Markdown links [label](https://...)
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
  return out
}

function markdownLikeToHtml(text: string): string {
  const lines = (text || '').replace(/\r\n/g, '\n').split('\n')
  const blocks: string[] = []
  let listType: 'ul' | 'ol' | null = null
  let listItems: string[] = []

  const flushList = () => {
    if (!listType || listItems.length === 0) return
    blocks.push(`<${listType}>${listItems.map((li) => `<li>${li}</li>`).join('')}</${listType}>`)
    listType = null
    listItems = []
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) {
      flushList()
      continue
    }

    if (/^---+$/.test(line)) {
      flushList()
      blocks.push('<hr />')
      continue
    }

    const h3Match = line.match(/^###\s+(.+)$/)
    if (h3Match) {
      flushList()
      blocks.push(`<h3>${inlineMarkdownToHtml(h3Match[1])}</h3>`)
      continue
    }

    const h2Match = line.match(/^##?\s+(.+)$/)
    if (h2Match) {
      flushList()
      blocks.push(`<h2>${inlineMarkdownToHtml(h2Match[1])}</h2>`)
      continue
    }

    const quoteMatch = line.match(/^>\s+(.+)$/)
    if (quoteMatch) {
      flushList()
      blocks.push(`<blockquote><p>${inlineMarkdownToHtml(quoteMatch[1])}</p></blockquote>`)
      continue
    }

    const ulMatch = line.match(/^[-*•]\s+(.+)$/)
    if (ulMatch) {
      if (listType && listType !== 'ul') flushList()
      listType = 'ul'
      listItems.push(inlineMarkdownToHtml(ulMatch[1]))
      continue
    }

    const olMatch = line.match(/^\d+[.)]\s+(.+)$/)
    if (olMatch) {
      if (listType && listType !== 'ol') flushList()
      listType = 'ol'
      listItems.push(inlineMarkdownToHtml(olMatch[1]))
      continue
    }

    const imgMatch = line.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)$/)
    if (imgMatch) {
      flushList()
      blocks.push(
        `<figure><img src="${escapeHtml(imgMatch[2])}" alt="${escapeHtml(imgMatch[1] || 'Article image')}" />${
          imgMatch[1] ? `<figcaption>${escapeHtml(imgMatch[1])}</figcaption>` : ''
        }</figure>`
      )
      continue
    }

    flushList()
    blocks.push(`<p>${inlineMarkdownToHtml(line)}</p>`)
  }

  flushList()
  return blocks.join('\n')
}

export function sanitizeRichHtml(rawContent: string): string {
  const input = (rawContent || '').trim()
  if (!input) return '<p></p>'

  const looksLikeHtml = /<(p|h1|h2|h3|h4|ul|ol|li|blockquote|figure|img|div|br|strong|em|a)\b/i.test(input)
  let html = looksLikeHtml ? input : markdownLikeToHtml(input)

  // Strip executable/dangerous tags & attributes
  html = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"')

  // Convert top-level <h1> inside article body to <h2> to preserve page H1 hierarchy
  html = html.replace(/<h1(\b[^>]*)>/gi, '<h2$1>').replace(/<\/h1>/gi, '</h2>')

  // Inject deterministic IDs onto h2 & h3 for Table of Contents
  let idx = 0
  html = html.replace(/<(h2|h3)(\b[^>]*)>([\s\S]*?)<\/\1>/gi, (_full, tag, attrs, inner) => {
    const cleanAttrs = String(attrs || '').replace(/\sid\s*=\s*("[^"]*"|'[^']*')/gi, '')
    const tocId = `section-${idx++}`
    return `<${tag.toLowerCase()} id="${tocId}"${cleanAttrs}>${inner}</${tag.toLowerCase()}>`
  })

  return html
}

export function extractTableOfContents(sanitizedHtml: string): TocHeading[] {
  const headings: TocHeading[] = []
  const regex = /<(h2|h3)\s+id="(section-\d+)"[^>]*>([\s\S]*?)<\/\1>/gi
  let match: RegExpExecArray | null
  while ((match = regex.exec(sanitizedHtml)) !== null) {
    const text = stripHtmlTags(match[3])
    if (text) {
      headings.push({
        id: match[2],
        text,
        level: match[1].toLowerCase() === 'h3' ? 3 : 2,
      })
    }
  }
  return headings
}

export function getPostType(post: Partial<NewsItem>): 'news' | 'blog' {
  return post.postType === 'blog' ? 'blog' : 'news'
}

export function getPostUrl(post: Partial<NewsItem>): string {
  const slugOrId = post.slug || post.id || ''
  return getPostType(post) === 'blog' ? `/blog/${slugOrId}` : `/news/${slugOrId}`
}

export function isPostPublished(post: Partial<NewsItem>): boolean {
  if (post.status === 'draft') return false
  return post.isPublished !== false
}

export function normalizeNewsItem(raw: Partial<NewsItem>): NewsItem {
  const title = (raw.title || 'Untitled Post').trim()
  const content = (raw.content || raw.summary || '').trim()
  const postType: 'news' | 'blog' = raw.postType === 'blog' ? 'blog' : 'news'
  const isPublished = raw.status ? raw.status === 'published' : raw.isPublished !== false

  return {
    id: raw.id || `${postType}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    slug: (raw.slug || '').trim() || slugifyPost(title),
    title,
    teluguTitle: raw.teluguTitle?.trim() || undefined,
    summary: (raw.summary || '').trim() || stripHtmlTags(content).slice(0, 180),
    content,
    coverImage:
      (raw.coverImage || '').trim() ||
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=80',
    category: (raw.category || (postType === 'blog' ? 'Local Guides' : 'Local News')).trim(),
    territoryId: raw.territoryId || 'territory_choutuppal',
    isPublished,
    status: raw.status || (isPublished ? 'published' : 'draft'),
    postType,
    authorName: (raw.authorName || 'Choutuppal Editorial Team').trim(),
    authorRole: (raw.authorRole || (postType === 'blog' ? 'Local Guide Editor' : 'Town Correspondent')).trim(),
    authorAvatar: raw.authorAvatar,
    tags: Array.isArray(raw.tags)
      ? raw.tags.map((t) => String(t).trim()).filter(Boolean)
      : [],
    featured: Boolean(raw.featured),
    readingTimeMinutes: raw.readingTimeMinutes || estimateReadingTime(content || title),
    seoTitle: raw.seoTitle?.trim() || undefined,
    seoDescription: raw.seoDescription?.trim() || undefined,
    focusKeyword: raw.focusKeyword?.trim() || undefined,
    allowComments: raw.allowComments !== false,
    reactions: raw.reactions || { like: 0, love: 0, insightful: 0 },
    comments: Array.isArray(raw.comments) ? raw.comments : [],
    views: Number(raw.views) || 0,
    createdAt: raw.createdAt || new Date().toISOString(),
    publishedAt: raw.publishedAt || raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || raw.createdAt || new Date().toISOString(),
    sourceUrl: raw.sourceUrl,
    sourceName: raw.sourceName,
    automationSource: raw.automationSource,
  }
}

export const DEFAULT_BLOG_POSTS: NewsItem[] = [
  {
    id: 'blog-1',
    slug: 'choutuppal-nh65-real-estate-guide',
    postType: 'blog',
    status: 'published',
    isPublished: true,
    featured: true,
    title: 'చౌటుప్పల్ నేషనల్ హైవే 65 రియల్ ఎస్టేట్ గైడ్ 2026: ఓపెన్ ప్లాట్ల కొనుగోలు సూత్రాలు',
    teluguTitle: 'NH-65 కారిడార్‌లో సురక్షితమైన DTCP & HMDA ప్లాట్లు ఎంచుకునే పూర్తి గైడ్',
    summary:
      'హైదరాబాద్–విజయవాడ నేషనల్ హైవే 65 పై DTCP & HMDA అప్రూవ్డ్ ప్లాట్లలో పెట్టుబడి పెట్టే ముందు తనిఖీ చేయాల్సిన ముఖ్యమైన పత్రాలు మరియు లొకేషన్ సూత్రాలు.',
    coverImage: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1000&q=80',
    category: 'Real Estate & NH-65',
    territoryId: 'territory_choutuppal',
    authorName: 'Ramesh Goud',
    authorRole: 'Real Estate Desk • Choutuppal',
    tags: ['NH-65', 'Real Estate', 'DTCP Plots', 'Choutuppal', 'Investment'],
    readingTimeMinutes: 4,
    views: 642,
    reactions: { like: 38, love: 19, insightful: 27 },
    allowComments: true,
    comments: [
      {
        id: 'cm_seed_1',
        postId: 'blog-1',
        authorName: 'Srinivas Reddy',
        text: 'చాలా ఉపయోగకరమైన సమాచారం అండీ. RERA నంబర్ ఎలా చెక్ చేయాలో కూడా చెప్పినందుకు ధన్యవాదాలు.',
        createdAt: '2026-12-10T09:30:00.000Z',
        status: 'published',
      },
    ],
    seoTitle: 'Choutuppal NH-65 Real Estate & Open Plots Buying Guide 2026',
    seoDescription:
      'Complete checklist for buying DTCP & HMDA approved open plots near Choutuppal NH-65 highway corridor, including RERA verification and growth zones.',
    focusKeyword: 'Choutuppal NH-65 real estate guide',
    createdAt: '2026-12-12T08:00:00.000Z',
    publishedAt: '2026-12-12T08:00:00.000Z',
    content: `<h2>1. ఎందుకు చౌటుప్పల్ NH-65 కారిడార్ హాట్‌స్పాట్‌గా మారింది?</h2>
<p>హైదరాబాద్ అవుటర్ రింగ్ రోడ్ (ORR Exit 11) నుండి కేవలం 25–30 నిమిషాల ప్రయాణ దూరంలో ఉండటం, <strong>RRR (Regional Ring Road)</strong> ప్రతిపాదనలు మరియు ఫార్మా/ఇండస్ట్రియల్ కారిడార్ వృద్ధి కారణంగా చౌటుప్పల్ రియల్ ఎస్టేట్ రంగం వేగంగా విస్తరిస్తోంది.</p>

<h2>2. ప్లాట్ కొనుగోలుకు ముందు తప్పనిసరిగా చెక్ చేయాల్సిన 5 అంశాలు</h2>
<ul>
  <li><strong>DTCP / HMDA లేఅవుట్ అప్రూవల్:</strong> లేఅవుట్ ప్లాన్‌కు LP నంబర్ ఉందో లేదో అధికారిక వెబ్‌సైట్‌లో ధృవీకరించుకోండి.</li>
  <li><strong>TS-RERA రిజిస్ట్రేషన్:</strong> ప్రతి వాణిజ్య వెంచర్‌కు RERA రిజిస్ట్రేషన్ తప్పనిసరి.</li>
  <li><strong>లింక్ డాక్యుమెంట్లు & EC:</strong> కనీసం గత 30 సంవత్సరాల Encumbrance Certificate (EC) మరియు పాస్‌బుక్ రికార్డులు పరిశీలించండి.</li>
  <li><strong>రోడ్లు మరియు మౌలిక వసతులు:</strong> 40 ఫీట్లు / 30 ఫీట్ల సీసీ లేదా బీటీ రోడ్లు, డ్రైనేజీ, అండర్‌గ్రౌండ్ ఎలక్ట్రిసిటీ సదుపాయాలు ఉన్నాయో చూడండి.</li>
  <li><strong>హైవే యాక్సెస్:</strong> NH-65 సర్వీస్ రోడ్డు నుండి దూరం మరియు చుట్టుపక్కల గ్రామాల కనెక్టివిటీని గమనించండి.</li>
</ul>

<blockquote><p><strong>ప్రో టిప్:</strong> భూమి కొనుగోలు ఒప్పందానికి ముందే ఒక లోకల్ రెవెన్యూ లాయర్‌తో పత్రాలను తనిఖీ చేయించుకోవడం ఎల్లప్పుడూ సురక్షితం.</p></blockquote>

<h2>3. ప్రధాన అభివృద్ధి ప్రాంతాలు</h2>
<h3>పెద్దకొండూరు, లింగోజీగూడెం & తూప్రాన్‌పేట బెల్ట్</h3>
<p>హైవేకు దగ్గరగా ఉండటం వల్ల నివాస మరియు పెట్టుబడి ప్లాట్లకు ఈ ప్రాంతాల్లో డిమాండ్ ఎక్కువగా ఉంది. చౌటుప్పల్ యాప్‌లోని <strong>Real Estate</strong> విభాగంలో ధృవీకరించబడిన ఓనర్ &amp; డీలర్ లిస్టింగ్‌లను మీరు నేరుగా చూడవచ్చు.</p>`,
  },
  {
    id: 'blog-2',
    slug: 'local-business-whatsapp-growth-choutuppal',
    postType: 'blog',
    status: 'published',
    isPublished: true,
    featured: false,
    title: 'చౌటుప్పల్ స్థానిక వ్యాపారులు వాట్సాప్ ద్వారా కస్టమర్లను ఎలా పెంచుకోవాలి?',
    teluguTitle: 'డిజిటల్ మార్కెటింగ్ & వాట్సాప్ ఆటోమేషన్‌తో మీ షాపు సేల్స్ రెట్టింపు చేయండి',
    summary:
      'డిజిటల్ మార్కెటింగ్ మరియు వాట్సాప్ బిజినెస్ ఆటోమేషన్ ద్వారా స్థానిక కస్టమర్ల ఆర్డర్లు, ఫోన్ కాల్స్ మరియు రిపీట్ విజిట్లు రెట్టింపు చేసే ప్రాక్టికల్ వ్యూహాలు.',
    coverImage: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1000&q=80',
    category: 'Business & Economy',
    territoryId: 'territory_choutuppal',
    authorName: 'Choutuppal Editorial Team',
    authorRole: 'Business Growth Desk',
    tags: ['Local Business', 'WhatsApp CRM', 'Choutuppal', 'Marketing'],
    readingTimeMinutes: 3,
    views: 485,
    reactions: { like: 29, love: 15, insightful: 22 },
    allowComments: true,
    comments: [],
    seoTitle: 'How Choutuppal Local Businesses Grow Orders via WhatsApp',
    seoDescription:
      'Actionable WhatsApp & local listing tips for shop owners, clinics, and service providers in Choutuppal to get more daily enquiries.',
    focusKeyword: 'Choutuppal business WhatsApp growth',
    createdAt: '2026-12-10T10:00:00.000Z',
    publishedAt: '2026-12-10T10:00:00.000Z',
    content: `<h2>1. లోకల్ డిజిటల్ ప్రెజెన్స్ ఎందుకు అవసరం?</h2>
<p>ఈ రోజు చౌటుప్పల్ మరియు చుట్టుపక్కల 30+ గ్రామాల ప్రజలు ఏ దుకాణం కావాలన్నా, ఏ సర్వీస్ కావాలన్నా ముందుగా ఫోన్‌లో వెతుకుతున్నారు. మీ షాప్ ఫోటోలు, లొకేషన్, టైమింగ్స్ మరియు వాట్సాప్ నంబర్ ఆన్‌లైన్‌లో స్పష్టంగా ఉంటే కస్టమర్లు నేరుగా మిమ్మల్ని సంప్రదిస్తారు.</p>

<h2>2. సేల్స్ పెంచే 4 సులభమైన మార్గాలు</h2>
<ol>
  <li><strong>QR కోడ్ &amp; డిజిటల్ ప్రొఫైల్:</strong> కౌంటర్ వద్ద మీ Choutuppal App QR కోడ్ ఉంచితే కస్టమర్లు ఒక్క స్కాన్‌తో రివ్యూలు ఇవ్వగలరు మరియు నంబర్ సేవ్ చేసుకోగలరు.</li>
  <li><strong>ఆఫర్ స్టోరీస్:</strong> వీకెండ్ డిస్కౌంట్లు లేదా కొత్త స్టాక్ వచ్చినప్పుడు 24-గంటల స్టోరీ అప్‌లోడ్ చేయండి.</li>
  <li><strong>వాట్సాప్ క్విక్ రిప్లై:</strong> ధరలు, హోమ్ డెలివరీ మరియు గూగుల్ మ్యాప్స్ పిన్‌ను ఒకే క్లిక్‌లో పంపండి.</li>
  <li><strong>ఫీచర్డ్ బ్యాడ్జ్:</strong> కేటగిరీ పేజీలో టాప్‌లో కనిపించడం ద్వారా కొత్త కస్టమర్ల నమ్మకాన్ని వేగంగా పొందండి.</li>
</ol>

<blockquote><p><strong>చౌటుప్పల్ యాప్ ప్రయోజనం:</strong> మీ బిజినెస్ లిస్టింగ్ వెబ్‌సైట్‌తో పాటు మా ఆటోమేటిక్ వాట్సాప్ బాట్‌లో కూడా కనిపిస్తుంది.</p></blockquote>`,
  },
  {
    id: 'blog-3',
    slug: 'choutuppal-municipality-development-updates',
    postType: 'blog',
    status: 'published',
    isPublished: true,
    featured: false,
    title: 'చౌటుప్పల్ మున్సిపాలిటీ తాజా అభివృద్ధి పనులు: రహదారుల విస్తరణ & మౌలిక వసతులు',
    teluguTitle: 'పట్టణంలో తాగునీరు, డ్రైనేజీ మరియు కమర్షియల్ రోడ్ల ఆధునీకరణ విశేషాలు',
    summary:
      'పట్టణంలో జరుగుతున్న తాగునీరు, అండర్‌గ్రౌండ్ డ్రైనేజీ, స్ట్రీట్ లైటింగ్ మరియు వాణిజ్య రోడ్ల ఆధునీకరణ ప్రాజెక్టుల తాజా సమాచారం.',
    coverImage: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=80',
    category: 'Municipality & Infra',
    territoryId: 'territory_choutuppal',
    authorName: 'Kiran Kumar',
    authorRole: 'Civic Correspondent',
    tags: ['Municipality', 'Choutuppal', 'Infrastructure', 'Roads'],
    readingTimeMinutes: 3,
    views: 390,
    reactions: { like: 24, love: 11, insightful: 18 },
    allowComments: true,
    comments: [],
    seoTitle: 'Choutuppal Municipality Development Works & Civic Infrastructure Updates',
    seoDescription:
      'Overview of road widening, drinking water pipelines, LED street lights, and drainage works across Choutuppal Municipality wards.',
    focusKeyword: 'Choutuppal municipality development',
    createdAt: '2026-12-08T09:00:00.000Z',
    publishedAt: '2026-12-08T09:00:00.000Z',
    content: `<h2>ప్రధాన పట్టణ మౌలిక సదుపాయాల అప్‌డేట్</h2>
<p>చౌటుప్పల్ మున్సిపల్ పరిధిలోని ప్రధాన రహదారులు, బస్టాండ్ జంక్షన్ మరియు అంతర్గత కాలనీ రోడ్లలో ట్రాఫిక్ రద్దీని తగ్గించేందుకు విస్తరణ మరియు మరమ్మతు పనులు దశలవారీగా కొనసాగుతున్నాయి.</p>

<h2>ముఖ్య పనులు ఒక చూపులో</h2>
<ul>
  <li>మెయిన్ రోడ్ డివైడర్లు మరియు సెంట్రల్ LED స్ట్రీట్ లైటింగ్ మెరుగుదల.</li>
  <li>వర్షాకాలంలో నీరు నిలవకుండా ప్రధాన కాలువల పూడికతీత మరియు బాక్స్ డ్రెయిన్ నిర్మాణం.</li>
  <li>మిషన్ భగీరథ ద్వారా ప్రతీ వార్డుకు సమయపాలనతో త్రాగునీటి సరఫరా పర్యవేక్షణ.</li>
</ul>

<h3>పౌర ఫిర్యాదుల కోసం</h3>
<p>మీ వార్డులో వీధి దీపాలు, నీటి సరఫరా లేదా పారిశుధ్య సమస్యలు ఉంటే <strong>Choutuppal App → Govt Contacts</strong> విభాగంలో సంబంధిత అధికారి నంబర్‌ను వెంటనే పొందవచ్చు.</p>`,
  },
  {
    id: 'blog-4',
    slug: 'choutuppal-24-7-emergency-services-guide',
    postType: 'blog',
    status: 'published',
    isPublished: true,
    featured: false,
    title: 'చౌటుప్పల్ 24/7 ఎమర్జెన్సీ సర్వీసులు: టాక్సీ, ఆటో, ప్లంబర్ & ఎలక్ట్రీషియన్ గైడ్',
    teluguTitle: 'అత్యవసర సమయాల్లో నమ్మకమైన స్థానిక సర్వీసులు వెంటనే పొందే విధానం',
    summary:
      'అత్యవసర పరిస్థితుల్లో ఒకే క్లిక్‌తో నమ్మకమైన అంబులెన్స్, టాక్సీ డ్రైవర్లు, మెకానిక్‌లు, ప్లంబర్లు మరియు ఎలక్ట్రీషియన్లను పొందే పూర్తి హ్యాండ్‌బుక్.',
    coverImage: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1000&q=80',
    category: 'Health & Emergency',
    territoryId: 'territory_choutuppal',
    authorName: 'Choutuppal Editorial Team',
    authorRole: 'Citizen Helpdesk',
    tags: ['Emergency Services', 'Choutuppal', 'Services', 'Telugu Guide'],
    readingTimeMinutes: 3,
    views: 518,
    reactions: { like: 41, love: 25, insightful: 16 },
    allowComments: true,
    comments: [],
    seoTitle: 'Choutuppal 24/7 Emergency Services, Ambulance & Local Technicians Guide',
    seoDescription:
      'Find 24/7 emergency contacts, hospitals, cab/auto stands, plumbers, and electricians in Choutuppal Mandal.',
    focusKeyword: 'Choutuppal emergency services',
    createdAt: '2026-12-05T11:30:00.000Z',
    publishedAt: '2026-12-05T11:30:00.000Z',
    content: `<h2>అత్యవసర సమయాల్లో సమయం వృథా కాకుండా...</h2>
<p>రాత్రి వేళలో వాహనం పాడైనా, ఇంట్లో ఎలక్ట్రికల్/ప్లంబింగ్ సమస్య వచ్చినా, లేదా హాస్పిటల్ అత్యవసర సహాయం కావాలన్నా వెంటనే ధృవీకరించిన ఫోన్ నంబర్లు అందుబాటులో ఉండటం చాలా ముఖ్యం.</p>

<h2>చౌటుప్పల్ యాప్‌లో లభించే ముఖ్య సర్వీసులు</h2>
<ul>
  <li><strong>ప్రభుత్వ &amp; ఎమర్జెన్సీ హెల్ప్‌లైన్లు:</strong> 100 (పోలీస్), 108 (అంబులెన్స్), 101 (ఫైర్), మరియు స్థానిక MRO / మున్సిపల్ కార్యాలయం.</li>
  <li><strong>24/7 లోకల్ సర్వీసెస్:</strong> హైవే బ్రేక్‌డౌన్ మెకానిక్, క్యాబ్స్, ఎలక్ట్రీషియన్లు, ప్లంబర్లు మరియు AC రిపేర్ టెక్నీషియన్లు.</li>
  <li><strong>మెడికల్ &amp; హాస్పిటల్స్:</strong> చౌటుప్పల్ సెంటర్ మరియు బైపాస్ పరిసరాల్లోని క్లినిక్‌లు మరియు 24-గంటల ఫార్మసీలు.</li>
</ul>`,
  },
  {
    id: 'news-seed-1',
    slug: 'choutuppal-market-yard-digital-directory-launch',
    postType: 'news',
    status: 'published',
    isPublished: true,
    featured: true,
    title: 'Choutuppal SuperApp Launches Instagram Reels & WordPress News Hub for Town Updates',
    teluguTitle: 'చౌటుప్పల్ ప్రజల కోసం సరికొత్త న్యూస్, బ్లాగ్ & రీల్స్ హబ్ ప్రారంభం',
    summary:
      'Citizens across Choutuppal Mandal can now read verified town news, real estate guides, and community stories with live comments and WhatsApp sharing.',
    coverImage: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1000&q=80',
    category: 'Local News',
    territoryId: 'territory_choutuppal',
    authorName: 'Choutuppal News Desk',
    authorRole: 'Local Bureau',
    tags: ['Choutuppal', 'Local News', 'Community', 'SuperApp'],
    readingTimeMinutes: 2,
    views: 312,
    reactions: { like: 19, love: 12, insightful: 9 },
    allowComments: true,
    comments: [],
    seoTitle: 'Choutuppal SuperApp News & Blogging Portal Launch',
    seoDescription:
      'Stay updated with daily municipal notices, local events, business announcements, and guides from Choutuppal Mandal.',
    focusKeyword: 'Choutuppal local news',
    createdAt: '2026-12-18T07:30:00.000Z',
    publishedAt: '2026-12-18T07:30:00.000Z',
    content: `<h2>Town-Wide Digital Bulletin &amp; Citizen Voices</h2>
<p>Choutuppal SuperApp has upgraded its News &amp; Blogging portal with full editorial categories, reading-time badges, instant table of contents, and interactive citizen comments so every important local announcement reaches residents across all 30+ surrounding villages.</p>

<h2>What Residents Can Do</h2>
<ul>
  <li>Filter town news and deep-dive local guides by category or #tag.</li>
  <li>React to useful public notices and share verified stories directly to family WhatsApp groups.</li>
  <li>Submit local event photos and town updates via WhatsApp for editorial review.</li>
</ul>`,
  },
]

export function getResolvedPosts(storeNews?: NewsItem[]): NewsItem[] {
  const existing = Array.isArray(storeNews) ? storeNews.map(normalizeNewsItem) : []
  const hasAnyBlog = existing.some((n) => n.postType === 'blog')
  const hasAnyNews = existing.some((n) => n.postType !== 'blog')

  const merged = [...existing]
  if (!hasAnyBlog) {
    merged.push(...DEFAULT_BLOG_POSTS.filter((d) => d.postType === 'blog').map(normalizeNewsItem))
  }
  if (!hasAnyNews) {
    merged.push(...DEFAULT_BLOG_POSTS.filter((d) => d.postType !== 'blog').map(normalizeNewsItem))
  }

  const sorted = merged.sort((a, b) => {
    const aFeat = a.featured ? 1 : 0
    const bFeat = b.featured ? 1 : 0
    if (bFeat !== aFeat) return bFeat - aFeat
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })

  // Guarantee no two posts in the feed display the same duplicate fallback cover photo
  const usedCovers = new Set<string>()
  return sorted.map((post) => {
    const cur = (post.coverImage || '').trim()
    if (!cur || usedCovers.has(cur)) {
      const uniquePhoto = pickTopicNewsImage({
        title: post.title,
        summary: post.summary,
        category: post.category,
        id: post.id,
        usedImages: usedCovers,
      })
      return { ...post, coverImage: uniquePhoto }
    }
    usedCovers.add(cur)
    return post
  })
}
