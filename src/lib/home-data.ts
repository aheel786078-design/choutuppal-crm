import { loadStore, FLAGSHIP_TERRITORY_ID, isListingPublished } from './store'
import { STANDARD_CATEGORIES, STANDARD_VILLAGES, PRESET_PHOTO_COVERS } from './constants'
import type { Listing, UserStory, BannerItem, NewsItem, ShortItem, TickerItem } from './types'
import { getListingEntitlementsMap } from './entitlement-resolver'
import { getResolvedPosts, isPostPublished } from './blog-utils'
import { restoreEditorialFromSupabase } from './editorial-automation'
import { withRedisCache } from './redis-cache'

const DEFAULT_STORIES: UserStory[] = [
  {
    id: 'st_default_1',
    businessId: 'lst_1',
    businessName: 'Sri Sai Ram Automobiles',
    ownerPhone: '9848012345',
    mediaUrl: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=800',
    caption: 'Weekend Monsoon Free Oil Checkup & Computer Wheel Alignment camp at Choutuppal bypass!',
    status: 'published',
    expiresAt: new Date(Date.now() + 86400000 * 7).toISOString(),
    createdAt: new Date().toISOString(),
    territoryId: 'territory_choutuppal',
  },
  {
    id: 'st_default_2',
    businessId: 'lst_2',
    businessName: 'Sri Thirumala Medicals',
    ownerPhone: '9441348175',
    mediaUrl: 'https://images.unsplash.com/photo-1586015555751-63bb77f4322a?w=800',
    caption: 'All genuine medicines, baby products & health supplements with flat 15% discount today!',
    status: 'published',
    expiresAt: new Date(Date.now() + 86400000 * 7).toISOString(),
    createdAt: new Date().toISOString(),
    territoryId: 'territory_choutuppal',
  },
  {
    id: 'st_default_3',
    businessId: 'lst_3',
    businessName: 'Hotel Swagath Grand & Bakers',
    ownerPhone: '9494348175',
    mediaUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800',
    caption: 'Special Authentic Dum Biryani & Fresh Bakery Pastries Family Combo Offer in Choutuppal!',
    status: 'published',
    expiresAt: new Date(Date.now() + 86400000 * 7).toISOString(),
    createdAt: new Date().toISOString(),
    territoryId: 'territory_choutuppal',
  },
]

const DEFAULT_BANNERS: BannerItem[] = [
  {
    id: 'bnr_default_1',
    title: 'చౌటుప్పల్ యాప్ లైవ్ | మీ వ్యాపారాన్ని ఉచితంగా రిజిస్టర్ చేసుకోండి',
    imageUrl: 'https://choutuppal.in/assets/choutuppal-app-banner.jpg',
    linkUrl: '/register',
    isActive: true,
    type: 'TOP_BANNER',
    territoryId: 'territory_choutuppal',
    clicks: 120,
    impressions: 1540,
    startDate: new Date().toISOString(),
  },
  {
    id: 'bnr_default_2',
    title: 'టాప్ హోమ్‌పేజీ బ్యానర్ యాడ్స్ ద్వారా 10,000+ స్థానిక కస్టమర్లను చేరుకోండి',
    imageUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80',
    linkUrl: 'https://wa.me/919494348175?text=Hi%20Choutuppal%2C%20I%20want%20to%20book%20a%20Banner%20Ad',
    isActive: true,
    type: 'TOP_BANNER',
    territoryId: 'territory_choutuppal',
    clicks: 85,
    impressions: 980,
    startDate: new Date().toISOString(),
  },
]

export async function getActiveStories(): Promise<UserStory[]> {
  const store = loadStore()
  const now = new Date().toISOString()
  const active = (store.stories || []).filter(
    (s) => s.status === 'published' && (!s.expiresAt || s.expiresAt > now)
  )
  if (active.length > 0) return active
  const anyPublished = (store.stories || []).filter((s) => s.status === 'published')
  return anyPublished.length > 0 ? anyPublished : DEFAULT_STORIES
}

export async function getActiveBanners(): Promise<BannerItem[]> {
  const store = loadStore()
  const active = (store.banners || []).filter((b) => b.isActive !== false)
  return active.length > 0 ? active : DEFAULT_BANNERS
}

export async function getCategories() {
  return STANDARD_CATEGORIES
}

export async function getVillages() {
  return STANDARD_VILLAGES
}

import { sanitizeImageUrl } from './utils'
export { sanitizeImageUrl }

export async function getFeaturedListings(): Promise<Listing[]> {
  const store = loadStore()
  const valid = (store.listings || []).filter(
    (l) =>
      isListingPublished(l) &&
      (l.territoryId || FLAGSHIP_TERRITORY_ID) === FLAGSHIP_TERRITORY_ID
  )

  // Pre-compute entitlement map once in O(L+S+P) instead of resolving inside comparator O(L log L)
  const entitlementsMap = getListingEntitlementsMap(store)

  // Sort featured & premium first using pre-indexed entitlement map
  return valid.sort((a, b) => {
    const entA = entitlementsMap.get(a.id)
    const entB = entitlementsMap.get(b.id)
    const featA = entA?.isFeatured ? 1 : 0
    const featB = entB?.isFeatured ? 1 : 0
    if (featB !== featA) return featB - featA

    const premA = entA?.isPremium ? 1 : 0
    const premB = entB?.isPremium ? 1 : 0
    if (premB !== premA) return premB - premA

    return (b.views || 0) - (a.views || 0)
  }).map((l) => ({
    ...l,
    coverImage: sanitizeImageUrl(l.coverImage),
  }))
}

export async function getRealEstateListings(): Promise<Listing[]> {
  const store = loadStore()
  return (store.listings || []).filter(
    (l) =>
      l.id !== 'lst_2' &&
      isListingPublished(l) &&
      (l.territoryId || FLAGSHIP_TERRITORY_ID) === FLAGSHIP_TERRITORY_ID &&
      (l.type === 'REAL_ESTATE' ||
        l.categoryId === 'cat-realestate' ||
        l.categoryName?.toLowerCase().includes('real estate'))
  ).map((l) => ({
    ...l,
    coverImage: sanitizeImageUrl(l.coverImage),
  }))
}

export async function getServiceListings(): Promise<Listing[]> {
  const store = loadStore()
  return (store.listings || []).filter(
    (l) =>
      isListingPublished(l) &&
      (l.territoryId || FLAGSHIP_TERRITORY_ID) === FLAGSHIP_TERRITORY_ID &&
      (l.type === 'SERVICE' ||
        l.categoryId === 'cat-services' ||
        l.categoryId === 'cat-transport' ||
        l.categoryId === 'cat-electrical')
  )
}

export async function getShorts(): Promise<ShortItem[]> {
  const store = loadStore()
  return (store.shorts || []).filter((s) => s.isActive !== false)
}

export async function getLatestNews(): Promise<NewsItem[]> {
  const store = loadStore()
  const posts = getResolvedPosts(store.news || []).filter((n) => isPostPublished(n))
  const newsOnly = posts.filter((n) => n.postType !== 'blog')
  return newsOnly.length > 0 ? newsOnly : posts
}

export async function getTickers(): Promise<TickerItem[]> {
  const store = loadStore()
  return (store.tickers || []).filter((t) => t.isActive !== false)
}

export interface BlogItem {
  id: string
  title: string
  slug: string
  excerpt: string | null
  coverImage: string | null
  createdAt: Date | string
  category?: string
  readingTimeMinutes?: number
}

export async function getBlogs(): Promise<BlogItem[]> {
  const store = loadStore()
  const posts = getResolvedPosts(store.news || []).filter((n) => isPostPublished(n))
  const blogPosts = posts.filter((n) => n.postType === 'blog')
  const source = blogPosts.length > 0 ? blogPosts : posts

  return source.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.summary || null,
    coverImage: p.coverImage || null,
    createdAt: p.createdAt,
    category: p.category,
    readingTimeMinutes: p.readingTimeMinutes,
  }))
}

export async function getHomePageData() {
  const { data } = await withRedisCache('home:page_data:v1', 45, async () => {
    await restoreEditorialFromSupabase(loadStore())
    const [
      stories,
      banners,
      categories,
      featured,
      realEstate,
      services,
      shorts,
      villages,
      latestNews,
      tickers,
      blogs,
    ] = await Promise.all([
      getActiveStories(),
      getActiveBanners(),
      getCategories(),
      getFeaturedListings(),
      getRealEstateListings(),
      getServiceListings(),
      getShorts(),
      getVillages(),
      getLatestNews(),
      getTickers(),
      getBlogs(),
    ])

    return {
      stories,
      banners,
      categories,
      featured: featured.slice(0, 50),
      realEstate: realEstate.slice(0, 20),
      services: services.slice(0, 20),
      shorts,
      villages,
      latestNews,
      tickers,
      blogs,
      totalListings: featured.length,
    }
  })

  return data
}
