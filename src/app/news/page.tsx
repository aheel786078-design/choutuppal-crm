import { loadStore } from '@/lib/store'
import { getResolvedPosts, isPostPublished } from '@/lib/blog-utils'
import { ensureFreshEditorialAutomation } from '@/lib/editorial-automation'
import { WpFeedView } from '@/components/blog/wp-feed-view'

export const dynamic = 'force-dynamic'

interface NewsPageProps {
  searchParams: Promise<{ category?: string; tag?: string; q?: string }>
}

export default async function NewsPage({ searchParams }: NewsPageProps) {
  const params = await searchParams
  const store = loadStore()
  await ensureFreshEditorialAutomation(store)
  const posts = getResolvedPosts(store.news || []).filter((n) => isPostPublished(n))

  return (
    <WpFeedView
      posts={posts}
      mode="news"
      initialCategory={params.category || 'All'}
      initialTag={params.tag || ''}
      initialQuery={params.q || ''}
    />
  )
}
