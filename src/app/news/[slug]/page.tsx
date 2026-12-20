import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { loadStore } from '@/lib/store'
import { getResolvedPosts, isPostPublished } from '@/lib/blog-utils'
import { restoreEditorialFromSupabase } from '@/lib/editorial-automation'
import { WpArticleView } from '@/components/blog/wp-article-view'

export const dynamic = 'force-dynamic'

interface NewsPageProps {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: NewsPageProps): Promise<Metadata> {
  const { slug } = await params
  const store = loadStore()
  await restoreEditorialFromSupabase(store)
  const article = getResolvedPosts(store.news || []).find((n) => n.slug === slug || n.id === slug)

  if (!article) return { title: 'Article Not Found | Choutuppal App' }

  return {
    title: article.seoTitle || `${article.title} | Choutuppal News`,
    description: article.seoDescription || article.summary,
    openGraph: {
      title: article.seoTitle || article.title,
      description: article.seoDescription || article.summary,
      images: article.coverImage ? [{ url: article.coverImage }] : undefined,
      type: 'article',
    },
  }
}

export default async function NewsDetailPage({ params }: NewsPageProps) {
  const { slug } = await params
  const store = loadStore()
  await restoreEditorialFromSupabase(store)
  const allPosts = getResolvedPosts(store.news || []).filter((n) => isPostPublished(n))
  const article = getResolvedPosts(store.news || []).find((n) => n.slug === slug || n.id === slug)

  if (!article) {
    notFound()
  }

  return <WpArticleView article={article} allPosts={allPosts} />
}
