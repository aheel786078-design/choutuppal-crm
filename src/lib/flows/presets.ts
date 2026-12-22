import type { FlowButton, FlowListSection, FlowNode, FlowStatus, WhatsAppFlow } from '@/lib/types'

export interface SmartFlowPreset {
  id: string
  name: string
  nameTe: string
  badge: string
  icon: string
  description: string
  keywords: string[]
  stepName: string
  text: string
  mediaUrl?: string
  mediaType?: 'image' | 'video' | 'document'
  footerText?: string
  buttons?: FlowButton[]
  listButtonText?: string
  listSections?: FlowListSection[]
  replySteps?: Array<{
    id: string
    name: string
    text: string
  }>
}

export const SMART_FLOW_PRESETS: SmartFlowPreset[] = [
  {
    id: 'welcome_3buttons',
    name: 'Welcome + 3 Quick Buttons',
    nameTe: 'స్వాగతం & 3 బటన్లు',
    badge: 'Most Popular',
    icon: '👋',
    description: 'ఫోటో బ్యానర్, తెలుగు స్వాగతం మరియు 3 డైరెక్ట్ బటన్లు (వ్యాపారాలు, ఆఫర్లు, ఎమర్జెన్సీ).',
    keywords: ['hi', 'hello', 'నమస్కారం', 'start', 'menu'],
    stepName: 'Step 1: స్వాగతం (Welcome)',
    mediaUrl: 'https://choutuppal.in/assets/choutuppal-app-banner.jpg',
    mediaType: 'image',
    footerText: 'చౌటుప్పల్ యాప్ 24/7 అధికారిక బాట్',
    text: `*నమస్కారం! చౌటుప్పల్ సూపర్ యాప్‌కు స్వాగతం* 🙏✨\n\nచౌటుప్పల్ మరియు పరిసర ప్రాంతాల వ్యాపారాలు, సేవలు, రియల్ ఎస్టేట్ మరియు అత్యవసర హెల్ప్‌లైన్ల సమాచారం ఒకే చోట.\n\nక్రింది బటన్లలో ఒకదాన్ని ఎంచుకోండి:\n🌐 పోర్టల్: https://choutuppal.in`,
    buttons: [
      { id: 'btn_t1_1', title: '🏢 వ్యాపారాలు', action: 'BUTTON_REPLY', nextNodeId: 'reply_businesses' },
      { id: 'btn_t1_2', title: '🏷️ ఆఫర్లు & డీల్స్', action: 'BUTTON_REPLY', nextNodeId: 'reply_offers' },
      { id: 'btn_t1_3', title: '🚨 ఎమర్జెన్సీ', action: 'BUTTON_REPLY', nextNodeId: 'reply_emergency' },
    ],
    replySteps: [
      {
        id: 'reply_businesses',
        name: 'Step 2: వ్యాపారాలు',
        text: `*చౌటుప్పల్ స్థానిక వ్యాపారాలు & దుకాణాలు* 🏢\n\nకిరాణా, మెడికల్, ఎలక్ట్రానిక్స్, హార్డ్‌వేర్ & సర్వీసుల ఫోన్ నంబర్లు:\n👉 https://choutuppal.in/listings`,
      },
      {
        id: 'reply_offers',
        name: 'Step 3: ఆఫర్లు & డీల్స్',
        text: `*నేటి ప్రత్యేక ఆఫర్లు & డిస్కౌంట్లు* 🏷️\n\nచౌటుప్పల్ షాపుల లేటెస్ట్ డీల్స్ చూడండి:\n👉 https://choutuppal.in/stories`,
      },
      {
        id: 'reply_emergency',
        name: 'Step 4: ఎమర్జెన్సీ',
        text: `*24/7 అత్యవసర నంబర్లు* 🚨\n• పోలీస్: 100\n• అంబులెన్స్: 108\n• ఫైర్: 101\n• కరెంట్: 1912\n👉 https://choutuppal.in/government-contacts`,
      },
    ],
  },
  {
    id: 'services_interactive_list',
    name: 'Interactive Services Menu',
    nameTe: 'సర్వీసెస్ లిస్ట్ మెనూ',
    badge: 'Directory Menu',
    icon: '📋',
    description: 'కస్టమర్ "మెనూ చూడండి" నొక్కితే కేటగిరీల జాబితా (రియల్ ఎస్టేట్, షాపులు, సర్వీసులు) వస్తుంది.',
    keywords: ['services', 'directory', 'సేవలు', 'షాపులు'],
    stepName: 'Step 1: సేవల మెనూ',
    mediaUrl: '',
    footerText: 'చౌటుప్పల్ యాప్ సర్వీస్ డైరెక్టరీ',
    text: `*చౌటుప్పల్ అధికారిక సర్వీస్ డైరెక్టరీ* 📋\n\nక్రింది *'మెనూ చూడండి'* బటన్ నొక్కి మీకు కావలసిన సేవను ఎంచుకోండి:`,
    listButtonText: 'మెనూ చూడండి',
    listSections: [
      {
        title: 'ప్రధాన సేవలు',
        rows: [
          { id: 'r_s1', title: 'రియల్ ఎస్టేట్ & ప్లాట్లు', description: 'ఓపెన్ ప్లాట్లు & భూములు', nextNodeId: 'reply_re' },
          { id: 'r_s2', title: 'షాపులు & మార్కెట్', description: 'కిరాణా, బట్టలు, ఎలక్ట్రానిక్స్', nextNodeId: 'reply_shops' },
          { id: 'r_s3', title: 'ఎలక్ట్రికల్ & ప్లంబింగ్', description: '24/7 రిపేర్ నిపుణులు', nextNodeId: 'reply_tech' },
        ],
      },
    ],
    replySteps: [
      {
        id: 'reply_re',
        name: 'Step 2: రియల్ ఎస్టేట్',
        text: `*చౌటుప్పల్ రియల్ ఎస్టేట్ & ఓపెన్ ప్లాట్లు* 🏡\n👉 https://choutuppal.in/real-estate`,
      },
      {
        id: 'reply_shops',
        name: 'Step 3: షాపులు',
        text: `*చౌటుప్పల్ షాపులు & వ్యాపారాలు* 🛍️\n👉 https://choutuppal.in/listings`,
      },
      {
        id: 'reply_tech',
        name: 'Step 4: టెక్నీషియన్లు',
        text: `*ఎలక్ట్రీషియన్లు, ప్లంబర్లు & క్యాబ్స్* 🔧\n👉 https://choutuppal.in/services`,
      },
    ],
  },
  {
    id: 'real_estate_showcase',
    name: 'Real Estate & NH-65 Plots',
    nameTe: 'రియల్ ఎస్టేట్ & ప్లాట్లు',
    badge: 'Real Estate',
    icon: '🏡',
    description: 'NH-65 DTCP/HMDA ప్లాట్లు, సైట్ విజిట్ బుకింగ్ & బ్రోచర్ ఆటో-రిప్లై.',
    keywords: ['plots', 'real estate', 'ప్లాట్లు', 'భూమి', 'nh65'],
    stepName: 'Step 1: రియల్ ఎస్టేట్',
    mediaUrl: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1000&q=80',
    mediaType: 'image',
    footerText: 'చౌటుప్పల్ రియల్ ఎస్టేట్ హబ్',
    text: `*చౌటుప్పల్ NH-65 వెంచర్లు & ఓపెన్ ప్లాట్లు* 🏡✨\n\n• 100% క్లియర్ టైటిల్ & DTCP / HMDA అప్రూవల్\n• బ్యాంక్ లోన్ & తక్షణ రిజిస్ట్రేషన్ సదుపాయం\n\nవివరాల కోసం క్రింది బటన్ నొక్కండి:`,
    buttons: [
      { id: 'btn_re_1', title: '🗺️ వెంచర్లు చూడండి', action: 'BUTTON_REPLY', nextNodeId: 'reply_ventures' },
      { id: 'btn_re_2', title: '📞 సైట్ విజిట్ బుక్', action: 'BUTTON_REPLY', nextNodeId: 'reply_visit' },
    ],
    replySteps: [
      {
        id: 'reply_ventures',
        name: 'Step 2: వెంచర్లు',
        text: `చౌటుప్పల్‌లో అందుబాటులో ఉన్న అన్ని వెంచర్ల లిస్ట్:\n👉 https://choutuppal.in/real-estate`,
      },
      {
        id: 'reply_visit',
        name: 'Step 3: సైట్ విజిట్',
        text: `సైట్ విజిట్ కోసం మీ పేరు & కావలసిన రోజును మెసేజ్ చేయండి. మా ప్రతినిధి మిమ్మల్ని త్వరలో సంప్రదిస్తారు! 📞 9494348175`,
      },
    ],
  },
  {
    id: 'offers_and_discounts',
    name: 'Hot Offers & Deals',
    nameTe: 'ఆఫర్లు & డిస్కౌంట్లు',
    badge: 'Offers',
    icon: '🏷️',
    description: 'షాపుల తగ్గింపు కూపన్లు మరియు వీకెండ్ ఆఫర్ల ఆటో-రిప్లై.',
    keywords: ['offers', 'deals', 'ఆఫర్లు', 'డిస్కౌంట్', 'discount'],
    stepName: 'Step 1: ఆఫర్లు',
    footerText: 'చౌటుప్పల్ యాప్ డీల్స్',
    text: `*చౌటుప్పల్ సూపర్ ఆఫర్లు & డీల్స్!* 🏷️✨\n\nఈ వారం లోకల్ షాపులలో ప్రత్యేక తగ్గింపు ఆఫర్లు అందుబాటులో ఉన్నాయి!\n👉 https://choutuppal.in/stories`,
    buttons: [
      { id: 'btn_of_1', title: '🛍️ ఆఫర్లు చూడండి', action: 'BUTTON_REPLY', nextNodeId: 'reply_all_offers' },
      { id: 'btn_of_2', title: '📢 బిజినెస్ యాడ్', action: 'BUTTON_REPLY', nextNodeId: 'reply_promote' },
    ],
    replySteps: [
      {
        id: 'reply_all_offers',
        name: 'Step 2: ఆఫర్లు లింక్',
        text: `ప్రస్తుత ఆఫర్లు అన్నీ ఇక్కడ చూడండి:\n👉 https://choutuppal.in/stories`,
      },
      {
        id: 'reply_promote',
        name: 'Step 3: వ్యాపార ప్రచారం',
        text: `మీ షాప్ ఆఫర్ ప్రమోట్ చేయాలంటే ఇక్కడ రిజిస్టర్ చేయండి:\n👉 https://choutuppal.in/register`,
      },
    ],
  },
  {
    id: 'emergency_helpline',
    name: '24/7 Emergency Numbers',
    nameTe: 'ఎమర్జెన్సీ హెల్ప్‌లైన్',
    badge: 'Emergency',
    icon: '🚨',
    description: 'పోలీస్ (100), అంబులెన్స్ (108), ఫైర్ (101), కరెంట్ (1912) తక్షణ నంబర్లు.',
    keywords: ['emergency', 'police', 'ambulance', '108', '100', 'ఎమర్జెన్సీ'],
    stepName: 'Step 1: ఎమర్జెన్సీ',
    footerText: '24/7 అత్యవసర సహాయం',
    text: `*చౌటుప్పల్ 24/7 అత్యవసర నంబర్లు* 🚨\n\n• పోలీస్: 100\n• అంబులెన్స్: 108\n• ఫైర్: 101\n• కరెంట్ హెల్ప్‌లైన్: 1912\n\nపూర్తి ప్రభుత్వ అధికారుల నంబర్లు:\n👉 https://choutuppal.in/government-contacts`,
    buttons: [
      { id: 'btn_em_1', title: '🏥 హాస్పిటల్స్', action: 'BUTTON_REPLY', nextNodeId: 'reply_hosp' },
      { id: 'btn_em_2', title: '🏛️ ప్రభుత్వ నంబర్లు', action: 'BUTTON_REPLY', nextNodeId: 'reply_govt' },
    ],
    replySteps: [
      {
        id: 'reply_hosp',
        name: 'Step 2: హాస్పిటల్స్',
        text: `చౌటుప్పల్ హాస్పిటల్స్ & మెడికల్ స్టోర్లు:\n👉 https://choutuppal.in/listings?q=hospital`,
      },
      {
        id: 'reply_govt',
        name: 'Step 3: ప్రభుత్వ కార్యాలయాలు',
        text: `MRO, మున్సిపల్, పోలీస్ & ఇతర శాఖల నంబర్లు:\n👉 https://choutuppal.in/government-contacts`,
      },
    ],
  },
]

export function buildFlowFromPreset(
  preset: SmartFlowPreset,
  status: FlowStatus = 'published'
): Partial<WhatsAppFlow> {
  const entryId = 'entry_message'
  const nodes: FlowNode[] = [
    {
      id: 'start',
      type: 'start',
      name: 'Start',
      config: { nextNodeId: entryId, next_node_key: entryId },
      positionX: 100,
      positionY: 80,
    },
    {
      id: entryId,
      type: preset.buttons?.length ? 'send_buttons' : preset.listSections?.length ? 'send_list' : 'send_message',
      name: preset.stepName,
      config: {
        text: preset.text,
        mediaUrl: preset.mediaUrl || undefined,
        mediaType: preset.mediaType || 'image',
        footerText: preset.footerText || 'చౌటుప్పల్ యాప్ 24/7 బాట్',
        buttons: preset.buttons || [],
        listSections: preset.listSections || [],
        listButtonText: preset.listButtonText || 'మెనూ చూడండి',
      },
      positionX: 100,
      positionY: 220,
    },
    ...(preset.replySteps || []).map((rs, idx) => ({
      id: rs.id,
      type: 'send_message' as const,
      name: rs.name,
      config: {
        text: rs.text,
        footerText: 'చౌటుప్పల్ యాప్ 24/7 బాట్',
      },
      positionX: 100 + idx * 240,
      positionY: 380,
    })),
    {
      id: 'end_terminal',
      type: 'end',
      name: 'End',
      config: {},
      positionX: 100,
      positionY: 540,
    },
  ]

  return {
    id: `flow_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: `${preset.nameTe} (${preset.name})`,
    description: preset.description,
    status,
    isActive: status === 'published',
    initial_message: preset.text,
    button_options: (preset.buttons || []).map((b) => b.title),
    imageUrl: preset.mediaUrl || '',
    mediaUrl: preset.mediaUrl || '',
    mediaType: preset.mediaType || 'image',
    triggers: preset.keywords.map((kw) => ({
      type: 'keyword' as const,
      value: kw,
      territoryId: 'territory_choutuppal',
    })),
    trigger_keywords: preset.keywords,
    nodes,
    entryNodeId: entryId,
    territoryId: 'territory_choutuppal',
  }
}

export function buildQuickFlowPayload(input: {
  name: string
  keywordsText: string
  messageText: string
  mediaUrl?: string
  buttons?: string[]
  status?: FlowStatus
}): Partial<WhatsAppFlow> {
  const keywords = input.keywordsText
    .split(/[,;]/)
    .map((k) => k.trim())
    .filter(Boolean)

  const cleanButtons: FlowButton[] = (input.buttons || [])
    .map((b) => b.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map((title, i) => ({
      id: `btn_q_${i + 1}`,
      title: title.slice(0, 20),
      action: 'BUTTON_REPLY',
      payload: title.slice(0, 20),
      nextNodeId: 'end_terminal',
    }))

  const entryId = 'entry_message'
  const status: FlowStatus = input.status || 'published'

  const nodes: FlowNode[] = [
    {
      id: 'start',
      type: 'start',
      name: 'Start',
      config: { nextNodeId: entryId, next_node_key: entryId },
      positionX: 100,
      positionY: 80,
    },
    {
      id: entryId,
      type: cleanButtons.length > 0 ? 'send_buttons' : input.mediaUrl ? 'send_media' : 'send_message',
      name: 'Step 1: Welcome Reply',
      config: {
        text: input.messageText.trim(),
        mediaUrl: input.mediaUrl?.trim() || undefined,
        mediaType: 'image',
        footerText: 'చౌటుప్పల్ యాప్ 24/7 బాట్',
        buttons: cleanButtons,
      },
      positionX: 100,
      positionY: 220,
    },
    {
      id: 'end_terminal',
      type: 'end',
      name: 'End',
      config: {},
      positionX: 100,
      positionY: 420,
    },
  ]

  return {
    id: `flow_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: input.name.trim(),
    status,
    isActive: status === 'published',
    initial_message: input.messageText.trim(),
    button_options: cleanButtons.map((b) => b.title),
    imageUrl: input.mediaUrl?.trim() || '',
    mediaUrl: input.mediaUrl?.trim() || '',
    mediaType: 'image',
    triggers: keywords.map((kw) => ({
      type: 'keyword' as const,
      value: kw,
      territoryId: 'territory_choutuppal',
    })),
    trigger_keywords: keywords,
    nodes,
    entryNodeId: entryId,
    territoryId: 'territory_choutuppal',
  }
}
