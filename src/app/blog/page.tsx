import { loadStore } from '@/lib/store'
import { getResolvedPosts, isPostPublished } from '@/lib/blog-utils'
import { WpFeedView } from '@/components/blog/wp-feed-view'

export const dynamic = 'force-dynamic'

interface BlogPageProps {
  searchParams: Promise<{ category?: string; tag?: string; q?: string }>
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const params = await searchParams
  const store = loadStore()
  const posts = getResolvedPosts(store.news || []).filter((n) => isPostPublished(n))

  return (
    <WpFeedView
      posts={posts}
      mode="blog"
      initialCategory={params.category || 'All'}
      initialTag={params.tag || ''}
      initialQuery={params.q || ''}
    />
  )
}
