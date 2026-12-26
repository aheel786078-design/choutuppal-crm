import type { AdminDataStore, NewsItem } from './types'
import { FLAGSHIP_TERRITORY_ID, saveStore } from './store'
import { getSupabaseAdminClient } from './supabase'
import {
  DEFAULT_BLOG_POSTS,
  estimateReadingTime,
  normalizeNewsItem,
  slugifyPost,
  stripHtmlTags,
} from './blog-utils'
import { isStockFallbackImage, pickTopicNewsImage } from './news-images'
import { buildNewsSyndicationPayload, syndicatePublishedContent } from './social-syndication'
import { enqueueBackgroundJob } from './job-queue'

const DAILY_NEWS_COOLDOWN_MS = 20 * 60 * 60 * 1000 // 20 hours
const WEEKLY_BLOG_COOLDOWN_MS = 6.5 * 24 * 60 * 60 * 1000 // ~Once per week

export const DEFAULT_NEWS_QUERIES = ['చౌటుప్పల్', 'Choutuppal', 'Choutuppal NH-65']

const CATEGORY_COVER_IMAGES: Record<string, string> = {
  'Local News': 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1000&q=80',
  'Real Estate & NH-65': 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1000&q=80',
  'Business & Economy': 'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1000&q=80',
  'Municipality & Infra': 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=80',
  'Education & Jobs': 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1000&q=80',
  'Health & Emergency': 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1000&q=80',
  'Events & Culture': 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1000&q=80',
  'Local Guides': 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=1000&q=80',
}

interface WeeklyTopicTemplate {
  slugBase: string
  category: string
  teluguTitle: string
  englishSubtitle: string
  summary: string
  tags: string[]
  focusKeyword: string
  points: string[]
  proTip: string
  checklistTitle: string
}

export const WEEKLY_CHOUTUPPAL_TOPICS: WeeklyTopicTemplate[] = [
  {
    slugBase: 'choutuppal-dandumalkapur-industrial-park-jobs-guide',
    category: 'Education & Jobs',
    teluguTitle: 'చౌటుప్పల్ & దండుమల్కాపూర్ ఇండస్ట్రియల్ పార్క్: స్థానిక యువతకు ఉద్యోగ అవకాశాలు & గైడ్',
    englishSubtitle: 'Dandumalkapur MSME Green Industrial Park Jobs, Skills & Transport Guide',
    summary:
      'చౌటుప్పల్ సమీపంలోని దండుమల్కాపూర్ ఇండస్ట్రియల్ పార్క్‌లో ఉన్న ఫ్యాక్టరీలు, MSME యూనిట్లు, స్థానిక యువతకు ఉన్న ఉద్యోగ అవకాశాలు మరియు ప్రయాణ సౌకర్యాల పూర్తి గైడ్.',
    tags: ['Choutuppal', 'Dandumalkapur', 'Jobs', 'Industrial Park', 'Telugu Guide'],
    focusKeyword: 'Choutuppal Dandumalkapur jobs guide',
    checklistTitle: 'ఉద్యోగ అభ్యర్థులు సిద్ధం చేసుకోవాల్సిన ముఖ్య అంశాలు',
    points: [
      '<strong>టెక్నికల్ & నాన్-టెక్నికల్ విభాగాలు:</strong> ITI, డిప్లొమా, ఇంజనీరింగ్ మరియు అకౌంటింగ్ అభ్యర్థులకు ఫార్మా, ప్యాకేజింగ్, ఇంజనీరింగ్ కంపెనీలలో అవకాశాలు.',
      '<strong>స్థానిక రవాణా సౌకర్యం:</strong> చౌటుప్పల్ బస్టాండ్ నుండి దండుమల్కాపూర్ మరియు NH-65 మార్గంలో ఆటోలు & ఆర్టీసీ సర్వీసులు.',
      '<strong>డాక్యుమెంట్స్ చెక్‌లిస్ట్:</strong> ఆధార్ కార్డు, ఎడ్యుకేషన్ సర్టిఫికెట్లు, పాస్‌పోర్ట్ సైజ్ ఫోటోలు మరియు అప్‌డేట్ చేసిన రెజ్యూమ్ కాపీలు.',
      '<strong>చిన్న వ్యాపార అవకాశాలు:</strong> ఇండస్ట్రియల్ ఉద్యోగుల కోసం క్యాంటీన్లు, రూమ్స్/హాస్టల్స్ మరియు ట్రాన్స్‌పోర్ట్ సేవలు.',
    ],
    proTip: 'చౌటుప్పల్ యాప్‌లోని లోకల్ బిజినెస్ డైరెక్టరీ ద్వారా సమీపంలోని హాస్టల్స్, టైపింగ్ & జిరాక్స్ సెంటర్లను సులభంగా సంప్రదించండి.',
  },
  {
    slugBase: 'choutuppal-schools-colleges-education-handbook',
    category: 'Education & Jobs',
    teluguTitle: 'చౌటుప్పల్ మండలంలోని ప్రముఖ పాఠశాలలు, జూనియర్ & డిగ్రీ కాలేజీల ఎంపిక గైడ్',
    englishSubtitle: 'Parents Handbook for Selecting Schools, Junior Colleges & Coaching in Choutuppal',
    summary:
      'తల్లిదండ్రులు తమ పిల్లల కోసం చౌటుప్పల్‌లో మంచి స్కూలు లేదా కాలేజీని ఎంచుకునేటప్పుడు పరిగణించాల్సిన ఫీజులు, బస్సు సదుపాయం మరియు కరిక్యులం సూత్రాలు.',
    tags: ['Choutuppal', 'Education', 'Schools', 'Colleges', 'Telugu Guide'],
    focusKeyword: 'Choutuppal schools colleges guide',
    checklistTitle: 'అడ్మిషన్ తీసుకునే ముందు తనిఖీ చేయాల్సిన 4 అంశాలు',
    points: [
      '<strong>సిలబస్ & ఫలితాలు:</strong> CBSE, State Board మరియు ఫౌండేషన్ కోర్సుల గత 3 సంవత్సరాల ఉత్తీర్ణత శాతాన్ని గమనించండి.',
      '<strong>గ్రామాలకు బస్సు సదుపాయం:</strong> చుట్టుపక్కల గ్రామాల నుండి సేఫ్ స్కూల్ బస్సు రూట్లు మరియు GPS ట్రాకింగ్ సదుపాయం ఉందో చూడండి.',
      '<strong>ల్యాబ్స్ & స్పోర్ట్స్:</strong> సైన్స్ ల్యాబ్స్, కంప్యూటర్ ఎడ్యుకేషన్ మరియు ఆటస్థలం వసతులు పరిశీలించండి.',
      '<strong>ఫీజు పారదర్శకత:</strong> ట్యూషన్ ఫీజు, బుక్స్ మరియు ట్రాన్స్‌పోర్ట్ చార్జీల వివరాలను ముందే క్లియర్‌గా తెలుసుకోండి.',
    ],
    proTip: 'చౌటుప్పల్ యాప్ → Education విభాగంలో మండలంలోని పాఠశాలలు & కోచింగ్ సెంటర్ల ఫోన్ నంబర్లు ఒకే చోట పొందండి.',
  },
  {
    slugBase: 'choutuppal-agriculture-market-farmers-guide',
    category: 'Business & Economy',
    teluguTitle: 'చౌటుప్పల్ రైతు సోదరులకు ప్రత్యేక గైడ్: మార్కెట్ ధరలు, సీడ్స్ & ఆధునిక సాగు సూచనలు',
    englishSubtitle: 'Choutuppal Farmers Guide: Seeds, Fertilizers, Market Rates & Irrigation Tips',
    summary:
      'చౌటుప్పల్ మండలంలోని రైతులకు నాణ్యమైన విత్తనాలు, ఎరువుల ఎంపిక, ధాన్యం/పత్తి మార్కెటింగ్ మరియు ప్రభుత్వ పథకాల సమాచారం అందించే సమగ్ర బ్లాగ్.',
    tags: ['Choutuppal', 'Farmers', 'Agriculture', 'Market Yard', 'Telugu Guide'],
    focusKeyword: 'Choutuppal agriculture farmers guide',
    checklistTitle: 'రైతులు పాటించాల్సిన ముఖ్య జాగ్రత్తలు',
    points: [
      '<strong>అధీకృత డీలర్లు:</strong> ఎల్లప్పుడూ లైసెన్స్ ఉన్న ఫర్టిలైజర్ & సీడ్స్ షాపుల నుండి మాత్రమే బిల్లుతో విత్తనాలు కొనుగోలు చేయండి.',
      '<strong>భూసార పరీక్ష:</strong> సీజన్ ప్రారంభానికి ముందే మట్టి నమూనా పరీక్ష చేయించి అవసరమైన పోషకాలను మాత్రమే వాడండి.',
      '<strong>డ్రిప్ & స్ప్రింక్లర్ సబ్సిడీ:</strong> నీటి పొదుపు కోసం మైక్రో ఇరిగేషన్ ప్రభుత్వ సబ్సిడీ దరఖాస్తు వివరాలను తెలుసుకోండి.',
      '<strong>కోల్డ్ స్టోరేజ్ & రవాణా:</strong> కూరగాయలు మరియు పండ్ల పంటలను హైదరాబాద్ మార్కెట్లకు తరలించే ముందు ప్యాకింగ్ జాగ్రత్తలు తీసుకోండి.',
    ],
    proTip: 'వ్యవసాయ అధికారి లేదా స్థానిక ట్రాక్టర్/సప్లయర్ నంబర్ల కోసం Choutuppal App లోని Govt Contacts & Services చూడండి.',
  },
  {
    slugBase: 'choutuppal-weekend-temples-rachakonda-yadadri-guide',
    category: 'Events & Culture',
    teluguTitle: 'చౌటుప్పల్ నుండి వారాంతపు పర్యటన: యాదాద్రి, రాచకొండ కోట & స్థానిక ఆలయాల టూర్ గైడ్',
    englishSubtitle: 'Weekend Spiritual & Heritage Road Trips Starting from Choutuppal',
    summary:
      'చౌటుప్పల్ మరియు చుట్టుపక్కల ప్రాంతాల కుటుంబాలు ఆదివారం లేదా సెలవు రోజుల్లో సందర్శించదగ్గ ప్రసిద్ధ దేవాలయాలు మరియు చారిత్రక ప్రదేశాల పూర్తి గైడ్.',
    tags: ['Choutuppal', 'Yadadri', 'Rachakonda', 'Tourism', 'Events & Culture'],
    focusKeyword: 'Choutuppal weekend places Yadadri',
    checklistTitle: 'ప్రయాణానికి ముందు గుర్తుంచుకోవాల్సిన విషయాలు',
    points: [
      '<strong>యాదాద్రి లక్ష్మీనరసింహ స్వామి క్షేత్రం:</strong> చౌటుప్పల్ నుండి సుమారు 45–55 నిమిషాల ప్రయాణ దూరంలో ఆధ్యాత్మిక కేంద్రం.',
      '<strong>రాచకొండ కోట (Rachakonda Fort):</strong> ప్రకృతి ప్రేమికులు, ట్రెక్కింగ్ మరియు చారిత్రక శిల్పకళను చూడాలనుకునే వారికి అద్భుతమైన ప్రదేశం.',
      '<strong>ఉదయం వేళ ప్రయాణం:</strong> ఎండ తీవ్రత తక్కువగా ఉండేందుకు ఉదయం 7 గంటల లోపు ప్రయాణం ప్రారంభించడం ఉత్తమం.',
      '<strong>లోకల్ క్యాబ్ & ట్రావెల్స్:</strong> కుటుంబంతో వెళ్లేందుకు చౌటుప్పల్ యాప్‌లో 7-సీటర్ లేదా కారు బుకింగ్‌లు అందుబాటులో ఉంటాయి.',
    ],
    proTip: 'హైవే ప్రయాణానికి ముందే ఇంధనం, తాగునీరు మరియు ఫస్ట్ ఎయిడ్ కిట్ వాహనంలో సిద్ధంగా ఉంచుకోండి.',
  },
  {
    slugBase: 'choutuppal-house-construction-materials-guide',
    category: 'Real Estate & NH-65',
    teluguTitle: 'చౌటుప్పల్‌లో ఇల్లు నిర్మించుకుంటున్నారా? సిమెంట్, స్టీల్, సాండ్ & ప్లాన్ అప్రూవల్ గైడ్',
    englishSubtitle: 'Home Construction Cost, Municipal Permission & Building Material Guide in Choutuppal',
    summary:
      'చౌటుప్పల్ పట్టణం మరియు గ్రామ పంచాయతీలలో సొంత ఇల్లు కట్టుకునే ముందు బిల్డింగ్ ప్లాన్ అప్రూవల్, కాంట్రాక్టర్ ఎంపిక మరియు మెటీరియల్ కొనుగోలు సూచనలు.',
    tags: ['Choutuppal', 'Home Construction', 'Real Estate', 'Building Materials'],
    focusKeyword: 'Choutuppal house construction guide',
    checklistTitle: 'ఇంటి నిర్మాణ దశల చెక్‌లిస్ట్',
    points: [
      '<strong>మున్సిపల్ / పంచాయతీ అనుమతి:</strong> TG-bPASS పోర్టల్ ద్వారా బిల్డింగ్ పర్మిషన్ తీసుకున్న తర్వాతే పునాది పనులు మొదలుపెట్టండి.',
      '<strong>నాణ్యమైన స్టీల్ & సిమెంట్:</strong> ISI మార్క్ కలిగిన బ్రాండెడ్ మెటీరియల్‌ను చౌటుప్పల్ స్థానిక హోల్‌సేల్ డీలర్ల నుండి ధరలు పోల్చి కొనండి.',
      '<strong>ఎలక్ట్రికల్ & ప్లంబింగ్ లేఅవుట్:</strong> ప్లాస్టరింగ్‌కు ముందే వైరింగ్, బోర్‌వెల్, సంప్ మరియు సోలార్ పైపింగ్ పాయింట్లను ఖరారు చేసుకోండి.',
      '<strong>బడ్జెట్ రిజర్వ్:</strong> మొత్తం అంచనా వ్యయానికి అదనంగా 10–15% బడ్జెట్‌ను అత్యవసర ఖర్చుల కోసం పక్కన పెట్టుకోండి.',
    ],
    proTip: 'చౌటుప్పల్ యాప్‌లో హార్డ్‌వేర్ షాపులు, ఎలక్ట్రీషియన్లు, ప్లంబర్లు మరియు ఇంటీరియర్ డీలర్ల వివరాలను సులభంగా కనుగొనండి.',
  },
  {
    slugBase: 'choutuppal-rrr-highway-connectivity-investment-outlook',
    category: 'Real Estate & NH-65',
    teluguTitle: 'చౌటుప్పల్ RRR (రీజినల్ రింగ్ రోడ్) & NH-65 కనెక్టివిటీ: భవిష్యత్ అభివృద్ధి అంచనాలు',
    englishSubtitle: 'Choutuppal Regional Ring Road (RRR) & NH-65 Growth Corridor Outlook',
    summary:
      'రీజినల్ రింగ్ రోడ్ మరియు NH-65 విస్తరణ ప్రాజెక్టుల వల్ల చౌటుప్పల్ వాణిజ్య, నివాస మరియు లాజిస్టిక్స్ రంగాల్లో వస్తున్న మార్పుల విశ్లేషణ.',
    tags: ['NH-65', 'RRR', 'Real Estate', 'Choutuppal', 'Infrastructure'],
    focusKeyword: 'Choutuppal RRR NH-65 growth',
    checklistTitle: 'పెట్టుబడిదారులు గమనించాల్సిన కీలక అంశాలు',
    points: [
      '<strong>కనెక్టివిటీ ప్రయోజనం:</strong> హైదరాబాద్ తూర్పు భాగాన్ని విజయవాడ హైవేతో అనుసంధానించే కీలక జంక్షన్ చౌటుప్పల్.',
      '<strong>లాజిస్టిక్స్ & వేర్‌హౌసింగ్:</strong> హైవే వెంబడి గోదాములు, షోరూమ్‌లు మరియు హైవే ఫుడ్ కోర్టులకు పెరుగుతున్న డిమాండ్.',
      '<strong>నివాస కాలనీలు:</strong> ప్రశాంత వాతావరణం మరియు తక్కువ కాలుష్యంతో కూడిన అప్రూవ్డ్ గేటెడ్ కమ్యూనిటీలకు పెరుగుతున్న ఆదరణ.',
      '<strong>ధృవీకరణ తప్పనిసరి:</strong> ఎప్పుడైనా అధికారిక అలైన్‌మెంట్ మరియు ల్యాండ్ టైటిల్ క్లియరెన్స్ చూసిన తర్వాతే నిర్ణయం తీసుకోండి.',
    ],
    proTip: 'వారానికోసారి చౌటుప్పల్ రియల్ ఎస్టేట్ లిస్టింగ్‌లలో తాజా అప్రూవ్డ్ ప్లాట్లు మరియు ఇళ్ల వివరాలను పరిశీలించండి.',
  },
]

export function getEffectiveEditorialConfig(store: AdminDataStore) {
  const s = (store.settings || {}) as AdminDataStore['settings']
  const aiKey = (
    s.editorialAiApiKey ||
    process.env.GEMINI_API_KEY ||
    process.env.OPENAI_API_KEY ||
    ''
  ).trim()

  return {
    dailyNewsAutoEnabled: s.dailyNewsAutoEnabled !== false,
    dailyNewsAutoPublish: s.dailyNewsAutoPublish !== false,
    dailyNewsSearchQueries:
      Array.isArray(s.dailyNewsSearchQueries) && s.dailyNewsSearchQueries.length > 0
        ? s.dailyNewsSearchQueries
        : DEFAULT_NEWS_QUERIES,
    dailyNewsMaxPerRun: Math.min(Math.max(Number(s.dailyNewsMaxPerRun) || 4, 1), 10),
    dailyNewsLastRunAt: s.dailyNewsLastRunAt || '',
    dailyNewsLastStatus: s.dailyNewsLastStatus || '',
    weeklyBlogAutoEnabled: s.weeklyBlogAutoEnabled !== false,
    weeklyBlogAutoPublish: s.weeklyBlogAutoPublish !== false,
    weeklyBlogDayOfWeek:
      typeof s.weeklyBlogDayOfWeek === 'number' && s.weeklyBlogDayOfWeek >= 0 && s.weeklyBlogDayOfWeek <= 6
        ? s.weeklyBlogDayOfWeek
        : 1,
    weeklyBlogLastRunAt: s.weeklyBlogLastRunAt || '',
    weeklyBlogLastStatus: s.weeklyBlogLastStatus || '',
    aiKey,
  }
}

export async function restoreEditorialFromSupabase(store: AdminDataStore): Promise<void> {
  const supabase = getSupabaseAdminClient()
  if (!supabase) return

  try {
    const { data: t } = await supabase
      .from('territories')
      .select('branding')
      .eq('id', FLAGSHIP_TERRITORY_ID)
      .single()

    const ed = t?.branding?.editorialAutomation
    if (!ed || typeof ed !== 'object') return

    if (!store.settings) store.settings = {} as AdminDataStore['settings']
    const s = ed.settings
    if (s && typeof s === 'object') {
      if (typeof s.dailyNewsAutoEnabled === 'boolean') store.settings.dailyNewsAutoEnabled = s.dailyNewsAutoEnabled
      if (typeof s.dailyNewsAutoPublish === 'boolean') store.settings.dailyNewsAutoPublish = s.dailyNewsAutoPublish
      if (Array.isArray(s.dailyNewsSearchQueries)) store.settings.dailyNewsSearchQueries = s.dailyNewsSearchQueries
      if (typeof s.dailyNewsMaxPerRun === 'number') store.settings.dailyNewsMaxPerRun = s.dailyNewsMaxPerRun
      if (s.dailyNewsLastRunAt && !store.settings.dailyNewsLastRunAt) {
        store.settings.dailyNewsLastRunAt = s.dailyNewsLastRunAt
      }
      if (s.dailyNewsLastStatus && !store.settings.dailyNewsLastStatus) {
        store.settings.dailyNewsLastStatus = s.dailyNewsLastStatus
      }
      if (typeof s.weeklyBlogAutoEnabled === 'boolean') store.settings.weeklyBlogAutoEnabled = s.weeklyBlogAutoEnabled
      if (typeof s.weeklyBlogAutoPublish === 'boolean') store.settings.weeklyBlogAutoPublish = s.weeklyBlogAutoPublish
      if (typeof s.weeklyBlogDayOfWeek === 'number') store.settings.weeklyBlogDayOfWeek = s.weeklyBlogDayOfWeek
      if (s.weeklyBlogLastRunAt && !store.settings.weeklyBlogLastRunAt) {
        store.settings.weeklyBlogLastRunAt = s.weeklyBlogLastRunAt
      }
      if (s.weeklyBlogLastStatus && !store.settings.weeklyBlogLastStatus) {
        store.settings.weeklyBlogLastStatus = s.weeklyBlogLastStatus
      }
      if (s.editorialAiApiKey && !store.settings.editorialAiApiKey) {
        store.settings.editorialAiApiKey = s.editorialAiApiKey
      }
    }

    if (Array.isArray(ed.autoPosts) && ed.autoPosts.length > 0) {
      if (!Array.isArray(store.news)) store.news = []
      const existingKeys = new Set<string>()
      for (const n of store.news) {
        if (n.id) existingKeys.add(`id:${n.id}`)
        if (n.slug) existingKeys.add(`slug:${n.slug}`)
        if (n.sourceUrl) existingKeys.add(`src:${n.sourceUrl}`)
      }
      let added = false
      for (const p of ed.autoPosts as NewsItem[]) {
        if (
          existingKeys.has(`id:${p.id}`) ||
          existingKeys.has(`slug:${p.slug}`) ||
          (p.sourceUrl && existingKeys.has(`src:${p.sourceUrl}`))
        ) {
          continue
        }
        store.news.push(normalizeNewsItem(p))
        added = true
      }
      if (added) {
        saveStore(store)
        await refreshNewsPhotosInStore(store, { resolveRemoteOg: false, persist: true })
      }
    }
  } catch (err) {
    console.warn('[Editorial Automation] Restore from Supabase skipped:', err)
  }
}

export async function persistEditorialToSupabase(store: AdminDataStore): Promise<void> {
  const supabase = getSupabaseAdminClient()
  if (!supabase) return

  try {
    const { data: t } = await supabase
      .from('territories')
      .select('branding')
      .eq('id', FLAGSHIP_TERRITORY_ID)
      .single()

    const currentBranding = t?.branding || {}
    const s = store.settings || ({} as AdminDataStore['settings'])
    const autoPosts = (store.news || [])
      .filter((n) => n.automationSource === 'daily_news_auto' || n.automationSource === 'weekly_blog_auto')
      .slice(0, 40)

    const nextBranding = {
      ...currentBranding,
      editorialAutomation: {
        settings: {
          dailyNewsAutoEnabled: s.dailyNewsAutoEnabled,
          dailyNewsAutoPublish: s.dailyNewsAutoPublish,
          dailyNewsSearchQueries: s.dailyNewsSearchQueries,
          dailyNewsMaxPerRun: s.dailyNewsMaxPerRun,
          dailyNewsLastRunAt: s.dailyNewsLastRunAt,
          dailyNewsLastStatus: s.dailyNewsLastStatus,
          weeklyBlogAutoEnabled: s.weeklyBlogAutoEnabled,
          weeklyBlogAutoPublish: s.weeklyBlogAutoPublish,
          weeklyBlogDayOfWeek: s.weeklyBlogDayOfWeek,
          weeklyBlogLastRunAt: s.weeklyBlogLastRunAt,
          weeklyBlogLastStatus: s.weeklyBlogLastStatus,
          editorialAiApiKey: s.editorialAiApiKey,
        },
        autoPosts,
        updatedAt: new Date().toISOString(),
      },
    }

    await supabase
      .from('territories')
      .update({ branding: nextBranding, updated_at: new Date().toISOString() })
      .eq('id', FLAGSHIP_TERRITORY_ID)
  } catch (err) {
    console.warn('[Editorial Automation] Persist to Supabase failed:', err)
  }
}

function decodeXmlEntities(text: string): string {
  return (text || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .trim()
}

function extractXmlTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i')
  const match = block.match(regex)
  return match ? decodeXmlEntities(match[1]) : ''
}

export interface RssNewsCandidate {
  title: string
  link: string
  pubDate: string
  sourceName: string
  snippet: string
  imageUrl?: string
}

function isUsableNewsImageUrl(url?: string): boolean {
  if (!url) return false
  const clean = url.trim()
  if (!clean.startsWith('https://') && !clean.startsWith('http://')) return false
  const lower = clean.toLowerCase()
  if (
    lower.includes('news.google.com') ||
    lower.includes('gstatic.com') ||
    lower.includes('googleusercontent.com/static') ||
    lower.includes('favicon') ||
    lower.includes('.svg') ||
    lower.includes('logo') ||
    lower.includes('1x1')
  ) {
    return false
  }
  return true
}

function extractImageFromRssItem(itemXml: string, rawDesc: string): string | undefined {
  const patterns = [
    /<News:Image[^>]*>([^<]+)<\/News:Image>/i,
    /<media:content[^>]+url=["']([^"']+)["']/i,
    /<media:thumbnail[^>]+url=["']([^"']+)["']/i,
    /<enclosure[^>]+url=["']([^"']+)["']/i,
    /<img[^>]+src=["']([^"']+)["']/i,
  ]
  for (const pat of patterns) {
    const match = itemXml.match(pat) || rawDesc.match(pat)
    if (match?.[1]) {
      const candidate = decodeXmlEntities(match[1]).replace(/^http:\/\//i, 'https://')
      if (isUsableNewsImageUrl(candidate)) return candidate
    }
  }
  return undefined
}

async function resolveArticleOgImage(articleUrl: string): Promise<string | undefined> {
  if (!articleUrl || (!articleUrl.startsWith('http://') && !articleUrl.startsWith('https://'))) {
    return undefined
  }
  try {
    const res = await fetch(articleUrl, {
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: AbortSignal.timeout(3500),
    })
    if (!res.ok) return undefined
    const finalUrl = res.url || articleUrl
    // Read only head/top bytes for speed
    const html = (await res.text()).slice(0, 60000)

    const metaPatterns = [
      /<meta[^>]+(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image|twitter:image:src)["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|og:image:secure_url|twitter:image|twitter:image:src)["']/i,
    ]
    for (const pat of metaPatterns) {
      const m = html.match(pat)
      if (m?.[1]) {
        let resolved = decodeXmlEntities(m[1])
        if (resolved.startsWith('//')) resolved = `https:${resolved}`
        else if (resolved.startsWith('/')) {
          try {
            resolved = new URL(resolved, finalUrl).toString()
          } catch {
            continue
          }
        }
        resolved = resolved.replace(/^http:\/\//i, 'https://')
        if (isUsableNewsImageUrl(resolved)) return resolved
      }
    }
  } catch {
    // fallback handled by topic matcher
  }
  return undefined
}

export async function fetchGoogleNewsRss(queries: string[], limit = 6): Promise<RssNewsCandidate[]> {
  const endpoints: string[] = []
  for (const q of queries.slice(0, 3)) {
    const cleanQ = q.trim()
    if (!cleanQ) continue
    const hasTeluguChars = /[\u0C00-\u0C7F]/.test(cleanQ)
    if (hasTeluguChars) {
      endpoints.push(
        `https://news.google.com/rss/search?q=${encodeURIComponent(cleanQ)}&hl=te&gl=IN&ceid=IN:te`,
        `https://www.bing.com/news/search?q=${encodeURIComponent(cleanQ)}&format=rss&mkt=en-IN`
      )
    } else {
      endpoints.push(
        `https://news.google.com/rss/search?q=${encodeURIComponent(cleanQ)}&hl=te&gl=IN&ceid=IN:te`,
        `https://news.google.com/rss/search?q=${encodeURIComponent(cleanQ)}&hl=en-IN&gl=IN&ceid=IN:en`,
        `https://www.bing.com/news/search?q=${encodeURIComponent(cleanQ)}&format=rss&mkt=en-IN`
      )
    }
  }

  const seenLinks = new Set<string>()
  const seenTitles = new Set<string>()
  const results: RssNewsCandidate[] = []

  const relevanceTerms = [
    'choutuppal',
    'చౌటుప్పల్',
    'yadadri',
    'యాదాద్రి',
    'bhuvanagiri',
    'భువనగిరి',
    'bhongir',
    'భువన',
    'nh-65',
    'nh65',
    'munugode',
    'మునుగోడు',
    'dandumalkapur',
    'దండుమల్కాపూర్',
    'panthangi',
    'పంతంగి',
  ]

  const responses = await Promise.allSettled(
    endpoints.slice(0, 5).map(async (url) => {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'ChoutuppalSuperApp/1.0 (+https://choutuppal.in)' },
        signal: AbortSignal.timeout(7000),
      })
      if (!res.ok) return ''
      return res.text()
    })
  )

  for (const settled of responses) {
    if (settled.status !== 'fulfilled' || !settled.value) continue
    const xml = settled.value
    const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) || []

    for (const itemXml of itemMatches) {
      let rawTitle = extractXmlTag(itemXml, 'title')
      const sourceName = extractXmlTag(itemXml, 'source') || 'Local News Desk'
      // Google News appends " - Publisher" at end of title
      if (sourceName && rawTitle.endsWith(` - ${sourceName}`)) {
        rawTitle = rawTitle.slice(0, rawTitle.length - ` - ${sourceName}`.length).trim()
      }

      let link = extractXmlTag(itemXml, 'link')
      // Bing RSS wraps actual URL inside apiclick.aspx?url=...
      if (link.includes('bing.com/news/apiclick') && link.includes('url=')) {
        try {
          const parsedBing = new URL(link)
          const realUrl = parsedBing.searchParams.get('url')
          if (realUrl) link = realUrl
        } catch {
          // keep original link
        }
      }
      const pubDate = extractXmlTag(itemXml, 'pubDate') || new Date().toISOString()
      const rawDesc = extractXmlTag(itemXml, 'description')
      const rssImage = extractImageFromRssItem(itemXml, rawDesc)
      const snippet = stripHtmlTags(rawDesc)
        .replace(rawTitle, '')
        .replace(sourceName, '')
        .replace(/\s+/g, ' ')
        .trim()

      if (!rawTitle || !link) continue
      const titleKey = rawTitle.toLowerCase().slice(0, 70)
      if (seenLinks.has(link) || seenTitles.has(titleKey)) continue

      const hay = `${rawTitle} ${snippet}`.toLowerCase()
      const isRelevant = relevanceTerms.some((t) => hay.includes(t))
      if (!isRelevant) continue

      seenLinks.add(link)
      seenTitles.add(titleKey)
      results.push({
        title: rawTitle,
        link,
        pubDate: Number.isNaN(new Date(pubDate).getTime()) ? new Date().toISOString() : new Date(pubDate).toISOString(),
        sourceName,
        snippet,
        imageUrl: rssImage,
      })
    }
  }

  return results
    .sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime())
    .slice(0, limit)
}

function inferNewsCategory(text: string): string {
  const lower = text.toLowerCase()
  if (/plot|real estate|land|nh-65|nh65|dtcp|hmda|రియల్ ఎస్టేట్|భూమి|ప్లాట్/.test(lower)) {
    return 'Real Estate & NH-65'
  }
  if (/municipality|road|water|drainage|collector|electricity|మున్సిపాలిటీ|రోడ్డు|నీరు|విద్యుత్/.test(lower)) {
    return 'Municipality & Infra'
  }
  if (/school|college|exam|job|recruitment|విద్యార్థులు|పాఠశాల|ఉద్యోగ/.test(lower)) {
    return 'Education & Jobs'
  }
  if (/hospital|health|accident|police|fire|ఆసుపత్రి|ప్రమాదం|పోలీస్|ఆరోగ్య/.test(lower)) {
    return 'Health & Emergency'
  }
  if (/festival|temple|jathara|celebration|ఉత్సవం|ఆలయం|జాతర/.test(lower)) {
    return 'Events & Culture'
  }
  if (/business|market|farmer|industry|బజార్|వ్యాపారం|రైతు|ఇండస్ట్రియల్/.test(lower)) {
    return 'Business & Economy'
  }
  return 'Local News'
}

interface AiEditorialOutput {
  title: string
  teluguTitle?: string
  summary: string
  contentHtml: string
  category?: string
  tags?: string[]
  seoTitle?: string
  seoDescription?: string
}

async function generateWithOptionalAi(
  prompt: string,
  apiKey: string
): Promise<AiEditorialOutput | null> {
  if (!apiKey) return null

  try {
    let rawJsonText = ''

    if (apiKey.startsWith('AIza')) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.5 },
          }),
          signal: AbortSignal.timeout(12000),
        }
      )
      if (!res.ok) return null
      const json = await res.json()
      rawJsonText = json?.candidates?.[0]?.content?.parts?.[0]?.text || ''
    } else if (apiKey.startsWith('sk-')) {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'You are a senior Telugu local news & blog editor for Choutuppal (Yadadri Bhuvanagiri, Telangana). Always reply with valid JSON.',
            },
            { role: 'user', content: prompt },
          ],
          temperature: 0.5,
        }),
        signal: AbortSignal.timeout(12000),
      })
      if (!res.ok) return null
      const json = await res.json()
      rawJsonText = json?.choices?.[0]?.message?.content || ''
    }

    if (!rawJsonText) return null
    const parsed = JSON.parse(rawJsonText)
    if (!parsed?.title || !parsed?.contentHtml) return null
    return parsed as AiEditorialOutput
  } catch (err) {
    console.warn('[Editorial Automation] AI generation fallback triggered:', err)
    return null
  }
}

async function buildDailyNewsPost(
  candidate: RssNewsCandidate,
  autoPublish: boolean,
  aiKey: string,
  usedImages: Set<string>
): Promise<NewsItem> {
  const category = inferNewsCategory(`${candidate.title} ${candidate.snippet}`)
  const hasTelugu = /[\u0C00-\u0C7F]/.test(candidate.title)
  const publishedDate = new Date(candidate.pubDate).toLocaleDateString('te-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const aiResult = aiKey
    ? await generateWithOptionalAi(
        `Write a clean, mostly Telugu WordPress news article based on this local Choutuppal news item.
Headline: ${candidate.title}
Snippet: ${candidate.snippet || candidate.title}
Source: ${candidate.sourceName}
Published: ${candidate.pubDate}

Return strict JSON:
{
  "title": "Natural Telugu news headline",
  "teluguTitle": "Short English or Telugu subheadline",
  "summary": "2 sentence Telugu summary",
  "contentHtml": "Clean HTML using <h2>, <p>, <ul><li>, <blockquote> in Telugu summarizing the update neutrally without fabricating facts not in headline/snippet",
  "category": "${category}",
  "tags": ["Choutuppal", "Local News", "..."],
  "seoTitle": "SEO title under 65 chars",
  "seoDescription": "SEO description under 155 chars"
}`,
        aiKey
      )
    : null

  const title = aiResult?.title || candidate.title
  const teluguTitle =
    aiResult?.teluguTitle ||
    (hasTelugu ? `${candidate.sourceName} • చౌటుప్పల్ తాజా వార్త` : `చౌటుప్పల్ అప్‌డేట్ • ${candidate.sourceName}`)
  const summary =
    aiResult?.summary ||
    (candidate.snippet && candidate.snippet.length > 25
      ? candidate.snippet.slice(0, 200)
      : `చౌటుప్పల్ మరియు పరిసర ప్రాంతాలకు సంబంధించిన తాజా వార్త (${candidate.sourceName}, ${publishedDate}).`)

  const content =
    aiResult?.contentHtml ||
    `<h2>చౌటుప్పల్ తాజా వార్త సారాంశం</h2>
<p>${summary}</p>
<ul>
  <li><strong>ప్రాంతం:</strong> చౌటుప్పల్ / యాదాద్రి భువనగిరి జిల్లా</li>
  <li><strong>విభాగం:</strong> ${category}</li>
  <li><strong>వార్తా మూలం (Source):</strong> ${candidate.sourceName} (${publishedDate})</li>
</ul>
<blockquote><p>మరిన్ని వివరాల కోసం అసలు వార్తా కథనాన్ని దిగువ లింక్ ద్వారా చదవవచ్చు: <a href="${candidate.link}" target="_blank" rel="noopener noreferrer">${candidate.sourceName} — పూర్తి వార్త చదవండి</a></p></blockquote>`

  const tags = Array.from(
    new Set(['Choutuppal', 'చౌటుప్పల్', category, ...(aiResult?.tags || [])].map((t) => t.trim()).filter(Boolean))
  ).slice(0, 6)

  const slugBase = slugifyPost(hasTelugu ? `choutuppal-news-${Date.now().toString(36)}` : candidate.title)
  const resolvedOgImage = candidate.imageUrl || (await resolveArticleOgImage(candidate.link))
  const finalCoverImage =
    resolvedOgImage && !usedImages.has(resolvedOgImage)
      ? resolvedOgImage
      : pickTopicNewsImage({
          title,
          summary,
          category,
          id: candidate.link,
          usedImages,
        })
  usedImages.add(finalCoverImage)

  return normalizeNewsItem({
    id: `news_auto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    slug: slugBase,
    postType: 'news',
    status: autoPublish ? 'published' : 'draft',
    isPublished: autoPublish,
    title,
    teluguTitle,
    summary,
    content,
    coverImage: finalCoverImage,
    category,
    authorName: 'చౌటుప్పల్ న్యూస్ డెస్క్',
    authorRole: `Auto News Curated (${candidate.sourceName})`,
    tags,
    readingTimeMinutes: estimateReadingTime(content),
    seoTitle: aiResult?.seoTitle || `${title.slice(0, 58)} | Choutuppal News`,
    seoDescription: aiResult?.seoDescription || summary.slice(0, 155),
    focusKeyword: 'Choutuppal latest news',
    sourceUrl: candidate.link,
    sourceName: candidate.sourceName,
    automationSource: 'daily_news_auto',
    createdAt: candidate.pubDate,
    publishedAt: new Date().toISOString(),
  })
}

async function buildWeeklyBlogPost(
  topic: WeeklyTopicTemplate,
  autoPublish: boolean,
  aiKey: string
): Promise<NewsItem> {
  const aiResult = aiKey
    ? await generateWithOptionalAi(
        `Write an informative, structured Telugu WordPress local guide blog post for citizens of Choutuppal, Telangana.
Topic: ${topic.teluguTitle} (${topic.englishSubtitle})
Summary: ${topic.summary}
Key points to cover: ${topic.points.join(' | ')}

Return strict JSON:
{
  "title": "Engaging Telugu blog headline",
  "teluguTitle": "${topic.englishSubtitle}",
  "summary": "2 sentence Telugu blog summary",
  "contentHtml": "Rich Telugu WordPress HTML using <h2>, <h3>, <p>, <ul><li>, <blockquote> (around 350-500 words)",
  "category": "${topic.category}",
  "tags": ${JSON.stringify(topic.tags)},
  "seoTitle": "SEO title under 65 chars",
  "seoDescription": "SEO meta description under 155 chars"
}`,
        aiKey
      )
    : null

  const title = aiResult?.title || topic.teluguTitle
  const summary = aiResult?.summary || topic.summary
  const content =
    aiResult?.contentHtml ||
    `<h2>పరిచయం: చౌటుప్పల్ ప్రజల కోసం వారాంతపు ప్రత్యేక గైడ్</h2>
<p>${topic.summary}</p>

<h2>${topic.checklistTitle}</h2>
<ul>
  ${topic.points.map((pt) => `<li>${pt}</li>`).join('\n  ')}
</ul>

<blockquote><p><strong>చౌటుప్పల్ యాప్ సూచన:</strong> ${topic.proTip}</p></blockquote>

<h3>స్థానిక సహాయం &amp; అప్‌డేట్స్</h3>
<p>చౌటుప్పల్ మరియు చుట్టుపక్కల 30+ గ్రామాలకు సంబంధించిన వ్యాపారాలు, సర్వీసులు మరియు ప్రభుత్వ హెల్ప్‌లైన్ వివరాల కోసం ప్రతిరోజూ <strong>చౌటుప్పల్ యాప్</strong> ను సందర్శించండి.</p>`

  const slug = `${topic.slugBase}-${new Date().toISOString().slice(0, 10)}`

  return normalizeNewsItem({
    id: `blog_auto_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    slug,
    postType: 'blog',
    status: autoPublish ? 'published' : 'draft',
    isPublished: autoPublish,
    featured: true,
    title,
    teluguTitle: aiResult?.teluguTitle || topic.englishSubtitle,
    summary,
    content,
    coverImage: CATEGORY_COVER_IMAGES[topic.category] || CATEGORY_COVER_IMAGES['Local Guides'],
    category: aiResult?.category || topic.category,
    authorName: 'చౌటుప్పల్ ఎడిటోరియల్ టీమ్',
    authorRole: 'Weekly Local Guide Writer',
    tags: aiResult?.tags || topic.tags,
    readingTimeMinutes: estimateReadingTime(content),
    seoTitle: aiResult?.seoTitle || `${topic.englishSubtitle.slice(0, 58)} | Choutuppal`,
    seoDescription: aiResult?.seoDescription || summary.slice(0, 155),
    focusKeyword: topic.focusKeyword,
    sourceName: 'Choutuppal Weekly Editorial',
    automationSource: 'weekly_blog_auto',
    createdAt: new Date().toISOString(),
    publishedAt: new Date().toISOString(),
  })
}

function ensureStarterPostsMaterialized(store: AdminDataStore) {
  if (!Array.isArray(store.news)) store.news = []
  const hasBlog = store.news.some((n) => n.postType === 'blog')
  const hasNews = store.news.some((n) => n.postType !== 'blog')
  if (!hasBlog) {
    store.news.push(...DEFAULT_BLOG_POSTS.filter((d) => d.postType === 'blog').map(normalizeNewsItem))
  }
  if (!hasNews) {
    store.news.push(...DEFAULT_BLOG_POSTS.filter((d) => d.postType !== 'blog').map(normalizeNewsItem))
  }
}

export async function runDailyNewsAutomation(
  store: AdminDataStore,
  options: { force?: boolean } = {}
): Promise<{
  ran: boolean
  addedCount: number
  foundCount: number
  status: string
  posts: NewsItem[]
}> {
  const cfg = getEffectiveEditorialConfig(store)
  const { force = false } = options

  if (!force && !cfg.dailyNewsAutoEnabled) {
    return { ran: false, addedCount: 0, foundCount: 0, status: 'Daily news automation is paused', posts: [] }
  }

  if (!force && cfg.dailyNewsLastRunAt) {
    const elapsed = Date.now() - new Date(cfg.dailyNewsLastRunAt).getTime()
    if (!Number.isNaN(elapsed) && elapsed >= 0 && elapsed < DAILY_NEWS_COOLDOWN_MS) {
      return {
        ran: false,
        addedCount: 0,
        foundCount: 0,
        status: cfg.dailyNewsLastStatus || 'Already ran today',
        posts: [],
      }
    }
  }

  ensureStarterPostsMaterialized(store)
  const candidates = await fetchGoogleNewsRss(cfg.dailyNewsSearchQueries, cfg.dailyNewsMaxPerRun * 2)

  const existingUrls = new Set(
    store.news.map((n) => (n.sourceUrl || '').trim()).filter(Boolean)
  )
  const existingTitles = new Set(
    store.news.map((n) => n.title.toLowerCase().slice(0, 60))
  )
  const usedImages = new Set(
    store.news.map((n) => (n.coverImage || '').trim()).filter(Boolean)
  )

  const fresh = candidates
    .filter((c) => !existingUrls.has(c.link) && !existingTitles.has(c.title.toLowerCase().slice(0, 60)))
    .slice(0, cfg.dailyNewsMaxPerRun)

  const createdPosts: NewsItem[] = []
  for (const cand of fresh) {
    const post = await buildDailyNewsPost(cand, cfg.dailyNewsAutoPublish, cfg.aiKey, usedImages)
    store.news.unshift(post)
    createdPosts.push(post)
  }

  await refreshNewsPhotosInStore(store, { resolveRemoteOg: false, persist: false })

  if (!store.settings) store.settings = {} as AdminDataStore['settings']
  const nowIso = new Date().toISOString()
  const statusMsg =
    createdPosts.length > 0
      ? `Added ${createdPosts.length} Choutuppal news post(s) (${cfg.dailyNewsAutoPublish ? 'Published' : 'Saved as Draft'})`
      : `Searched ${candidates.length} headlines — no new unseen Choutuppal stories`

  store.settings.dailyNewsLastRunAt = nowIso
  store.settings.dailyNewsLastStatus = statusMsg
  saveStore(store)
  await persistEditorialToSupabase(store)

  if (cfg.dailyNewsAutoPublish && createdPosts.length > 0) {
    for (const post of createdPosts) {
      void enqueueBackgroundJob({
        type: 'social:syndicate_daily_news',
        fallbackTask: async () => syndicatePublishedContent(buildNewsSyndicationPayload(post), store),
      })
    }
  }

  return {
    ran: true,
    addedCount: createdPosts.length,
    foundCount: candidates.length,
    status: statusMsg,
    posts: createdPosts,
  }
}

export function getNextWeeklyTopic(store: AdminDataStore): WeeklyTopicTemplate {
  const existingSlugs = (store.news || []).map((n) => n.slug || '')
  const unused = WEEKLY_CHOUTUPPAL_TOPICS.find(
    (topic) => !existingSlugs.some((slug) => slug.startsWith(topic.slugBase))
  )
  if (unused) return unused
  // Rotate cleanly by week index once all 6 topics are covered
  const weekNum = Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000))
  return WEEKLY_CHOUTUPPAL_TOPICS[weekNum % WEEKLY_CHOUTUPPAL_TOPICS.length]
}

export async function runWeeklyBlogAutomation(
  store: AdminDataStore,
  options: { force?: boolean } = {}
): Promise<{
  ran: boolean
  addedCount: number
  status: string
  post?: NewsItem
}> {
  const cfg = getEffectiveEditorialConfig(store)
  const { force = false } = options

  if (!force && !cfg.weeklyBlogAutoEnabled) {
    return { ran: false, addedCount: 0, status: 'Weekly blog automation is paused' }
  }

  if (!force && cfg.weeklyBlogLastRunAt) {
    const elapsed = Date.now() - new Date(cfg.weeklyBlogLastRunAt).getTime()
    if (!Number.isNaN(elapsed) && elapsed >= 0 && elapsed < WEEKLY_BLOG_COOLDOWN_MS) {
      return {
        ran: false,
        addedCount: 0,
        status: cfg.weeklyBlogLastStatus || 'Weekly blog already published this week',
      }
    }
  }

  ensureStarterPostsMaterialized(store)
  const topic = getNextWeeklyTopic(store)
  const created = await buildWeeklyBlogPost(topic, cfg.weeklyBlogAutoPublish, cfg.aiKey)
  store.news.unshift(created)

  if (!store.settings) store.settings = {} as AdminDataStore['settings']
  const nowIso = new Date().toISOString()
  const statusMsg = `Published weekly blog: "${created.title.slice(0, 55)}..." (${cfg.weeklyBlogAutoPublish ? 'Live' : 'Draft'})`
  store.settings.weeklyBlogLastRunAt = nowIso
  store.settings.weeklyBlogLastStatus = statusMsg
  saveStore(store)
  await persistEditorialToSupabase(store)

  if (cfg.weeklyBlogAutoPublish) {
    void enqueueBackgroundJob({
      type: 'social:syndicate_weekly_blog',
      fallbackTask: async () => syndicatePublishedContent(buildNewsSyndicationPayload(created), store),
    })
  }

  return {
    ran: true,
    addedCount: 1,
    status: statusMsg,
    post: created,
  }
}

export async function refreshNewsPhotosInStore(
  store: AdminDataStore,
  options: { resolveRemoteOg?: boolean; persist?: boolean } = {}
): Promise<{ updatedCount: number }> {
  const { resolveRemoteOg = true, persist = true } = options
  if (!Array.isArray(store.news) || store.news.length === 0) {
    return { updatedCount: 0 }
  }

  const seenCovers = new Set<string>()
  let updatedCount = 0
  let remoteLookups = 0

  for (const item of store.news) {
    if (item.postType === 'blog') {
      if (item.coverImage) seenCovers.add(item.coverImage)
      continue
    }

    const cur = (item.coverImage || '').trim()
    const needsRefresh = !cur || isStockFallbackImage(cur) || seenCovers.has(cur)

    if (!needsRefresh) {
      seenCovers.add(cur)
      continue
    }

    let nextImage: string | undefined
    if (resolveRemoteOg && item.sourceUrl && remoteLookups < 8) {
      remoteLookups++
      const og = await resolveArticleOgImage(item.sourceUrl)
      if (og && !seenCovers.has(og)) {
        nextImage = og
      }
    }

    if (!nextImage) {
      nextImage = pickTopicNewsImage({
        title: item.title,
        summary: item.summary,
        category: item.category,
        id: item.id,
        usedImages: seenCovers,
      })
    } else {
      seenCovers.add(nextImage)
    }

    if (nextImage !== cur) {
      item.coverImage = nextImage
      updatedCount++
    }
  }

  if (updatedCount > 0 && persist) {
    saveStore(store)
    await persistEditorialToSupabase(store)
  }

  return { updatedCount }
}

let inFlightEditorialSync: Promise<void> | null = null

export async function ensureFreshEditorialAutomation(store: AdminDataStore): Promise<void> {
  if (inFlightEditorialSync) {
    await Promise.race([inFlightEditorialSync, new Promise((r) => setTimeout(r, 2500))])
    return
  }

  const run = (async () => {
    await restoreEditorialFromSupabase(store)
    const cfg = getEffectiveEditorialConfig(store)

    const newsDue =
      cfg.dailyNewsAutoEnabled &&
      (!cfg.dailyNewsLastRunAt ||
        Date.now() - new Date(cfg.dailyNewsLastRunAt).getTime() >= DAILY_NEWS_COOLDOWN_MS)

    const blogDue =
      cfg.weeklyBlogAutoEnabled &&
      (!cfg.weeklyBlogLastRunAt ||
        Date.now() - new Date(cfg.weeklyBlogLastRunAt).getTime() >= WEEKLY_BLOG_COOLDOWN_MS)

    if (newsDue) {
      await runDailyNewsAutomation(store, { force: false })
    }
    if (blogDue) {
      await runWeeklyBlogAutomation(store, { force: false })
    }
  })()

  inFlightEditorialSync = run.finally(() => {
    inFlightEditorialSync = null
  })

  // Guard page rendering speed: don't stall SSR longer than 4.5s on cold external RSS calls
  await Promise.race([inFlightEditorialSync, new Promise((r) => setTimeout(r, 4500))])
}
