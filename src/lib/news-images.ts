// Curated, topic-matched news photography pools so Choutuppal news cards
// show distinct, story-relevant photos instead of repeating one generic image.

interface TopicPhotoRule {
  pattern: RegExp
  photos: string[]
}

const TOPIC_PHOTO_RULES: TopicPhotoRule[] = [
  {
    // Police, Crime, Arrest, Inspection, Cybercrime
    pattern:
      /పోలీస్|అరెస్ట్|కేసు|నేరం|దొంగతనం|తనిఖీ|ఎస్పీ|డీఎస్పీ|సీఐ|గంజాయి|police|arrest|crime|theft|robbery|case|cyber|station|isp|sp\b/i,
    photos: [
      'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1453873531674-2151bcd01707?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1593115057322-e94b77572f20?auto=format&fit=crop&w=1000&q=80',
    ],
  },
  {
    // Road Accident, Highway, Traffic, Bus, RTC, Lorry
    pattern:
      /ప్రమాదం|బస్సు|ఆర్టీసీ|లారీ|కారు|ట్రాఫిక్|హైవే|టోల్|పంతంగి|accident|collision|bus|rtc|traffic|highway|nh-?65|toll|lorry|bike/i,
    photos: [
      'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=1000&q=80',
    ],
  },
  {
    // Rain, Flood, Tank, Lake, Weather, Water Supply
    pattern:
      /వర్షం|వరద|వాన|చెరువు|కుంట|వాగు|నీరు|తాగునీరు|భగీరథ|rain|flood|weather|monsoon|lake|water|reservoir|drainage/i,
    photos: [
      'https://images.unsplash.com/photo-1534274988757-a28bf1a57c17?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1000&q=80',
    ],
  },
  {
    // Farmers, Paddy, Cotton, Agriculture, Market Yard
    pattern:
      /రైతు|పంట|ధాన్యం|వడ్లు|పత్తి|వరి|కొనుగోలు|మార్కెట్|వ్యవసాయం|ఎరువులు|farmer|paddy|crop|cotton|agriculture|harvest|mandi|grain/i,
    photos: [
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1574943320219-553eb213f72d?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1464226184884-fa280b87c399?auto=format&fit=crop&w=1000&q=80',
    ],
  },
  {
    // Electricity, Power, Current, Transformer, Solar
    pattern:
      /కరెంట్|విద్యుత్|సబ్‌స్టేషన్|ట్రాన్స్‌ఫార్మర్|సోలార్|electricity|power|outage|substation|transformer|solar|grid/i,
    photos: [
      'https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1000&q=80',
    ],
  },
  {
    // Health, Hospital, Medical, Doctor, Dengue, Blood Camp
    pattern:
      /ఆసుపత్రి|వైద్య|డాక్టర్|ఆరోగ్య|రక్తదాన|మందులు|క్లినిక్|hospital|medical|doctor|health|clinic|camp|ambulance/i,
    photos: [
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1000&q=80',
    ],
  },
  {
    // Education, School, College, Exam, Students, Jobs
    pattern:
      /పాఠశాల|స్కూల్|కళాశాల|విద్యార్థ|పరీక్ష|ఉద్యోగ|రిక్రూట్|జాబ్|school|college|student|exam|university|education|job|recruitment/i,
    photos: [
      'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1427504494785-3a9ca7044f45?auto=format&fit=crop&w=1000&q=80',
    ],
  },
  {
    // Real Estate, Plots, Lands, RRR, Registration, Ventures
    pattern:
      /రియల్ ఎస్టేట్|ప్లాట్|భూమి|వెంచర్|రిజిస్ట్రేషన్|ధరణి|ఆర్‌ఆర్‌ఆర్|real estate|plot|land|layout|rrr|dtcp|hmda|construction/i,
    photos: [
      'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1582407947304-fd86f028f716?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1000&q=80',
    ],
  },
  {
    // Politics, Minister, Collector, MLA, Protest, Meeting, Municipality
    pattern:
      /మంత్రి|ఎమ్మెల్యే|ఎంపీ|కలెక్టర్|మున్సిపల్|మున్సిపాలిటీ|సభ|ధర్నా|ఆందోళన|అధికార|ప్రభుత్వ|minister|mla|collector|municipality|meeting|protest|review|official/i,
    photos: [
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1000&q=80',
    ],
  },
  {
    // Temples, Festivals, Yadadri, Culture, Celebrations
    pattern:
      /ఆలయం|గుడి|ఉత్సవ|జాతర|బోనాలు|బతుకమ్మ|యాదాద్రి|పండుగ|temple|festival|jathara|celebration|cultural|yadadri/i,
    photos: [
      'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1548013146-72479768bada?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?auto=format&fit=crop&w=1000&q=80',
    ],
  },
  {
    // Business, Industry, Dandumalkapur, Factory, Shop, Trade
    pattern:
      /వ్యాపారం|ఇండస్ట్రీ|ఫ్యాక్టరీ|దండుమల్కాపూర్|షాప్|దుకాణం|మార్కెట్|business|industry|factory|msme|shop|market|trade/i,
    photos: [
      'https://images.unsplash.com/photo-1557804506-669a67965ba0?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1000&q=80',
    ],
  },
]

// Diverse fallback journalism/town photos used when headline doesn't match a specific sub-topic
export const GENERAL_NEWS_PHOTO_POOL: string[] = [
  'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1495020689067-958852a7765e?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1557992260-ec58e38d363c?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1526470608268-f674ce90ebd4?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=1000&q=80',
  'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=1000&q=80',
]

function hashSeed(str: string): number {
  let h = 0
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0
  }
  return h
}

export function pickTopicNewsImage(options: {
  title?: string
  summary?: string
  category?: string
  id?: string
  usedImages?: Set<string>
}): string {
  const haystack = `${options.title || ''} ${options.summary || ''} ${options.category || ''}`
  const seed = hashSeed(`${options.id || ''}:${options.title || ''}`)

  let pool: string[] = []
  for (const rule of TOPIC_PHOTO_RULES) {
    if (rule.pattern.test(haystack)) {
      pool.push(...rule.photos)
    }
  }

  // Always include general fallback pool after topic-matched candidates
  const combined = Array.from(new Set([...pool, ...GENERAL_NEWS_PHOTO_POOL]))
  const primaryPool = pool.length > 0 ? pool : GENERAL_NEWS_PHOTO_POOL

  if (options.usedImages) {
    // Try unused from topic pool first
    for (let i = 0; i < primaryPool.length; i++) {
      const candidate = primaryPool[(seed + i) % primaryPool.length]
      if (!options.usedImages.has(candidate)) {
        options.usedImages.add(candidate)
        return candidate
      }
    }
    // Try unused from full pool so cards don't repeat
    for (let i = 0; i < combined.length; i++) {
      const candidate = combined[(seed + i) % combined.length]
      if (!options.usedImages.has(candidate)) {
        options.usedImages.add(candidate)
        return candidate
      }
    }
  }

  const chosen = primaryPool[seed % primaryPool.length]
  options.usedImages?.add(chosen)
  return chosen
}

export function isStockFallbackImage(url?: string): boolean {
  if (!url) return true
  const clean = url.trim()
  if (!clean || clean.includes('news.google.com') || clean.includes('gstatic.com')) return true
  return (
    GENERAL_NEWS_PHOTO_POOL.includes(clean) ||
    TOPIC_PHOTO_RULES.some((r) => r.photos.includes(clean))
  )
}
