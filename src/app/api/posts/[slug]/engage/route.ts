import { NextResponse } from 'next/server'
import { loadStore, mutateStore } from '@/lib/store'
import { DEFAULT_BLOG_POSTS, getResolvedPosts, normalizeNewsItem } from '@/lib/blog-utils'
import type { PostComment } from '@/lib/types'

export const dynamic = 'force-dynamic'

function ensureSeededIfNeeded(storeNews: any[]) {
  const hasAnyBlog = storeNews.some((n) => n.postType === 'blog')
  const hasAnyNews = storeNews.some((n) => n.postType !== 'blog')
  if (!hasAnyBlog) {
    storeNews.push(...DEFAULT_BLOG_POSTS.filter((d) => d.postType === 'blog').map(normalizeNewsItem))
  }
  if (!hasAnyNews) {
    storeNews.push(...DEFAULT_BLOG_POSTS.filter((d) => d.postType !== 'blog').map(normalizeNewsItem))
  }
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params
    const store = loadStore()
    const posts = getResolvedPosts(store.news || [])
    const post = posts.find((p) => p.slug === slug || p.id === slug)

    if (!post) {
      return NextResponse.json({ success: false, error: 'Post not found' }, { status: 404 })
    }

    const comments = (post.comments || [])
      .filter((c) => c.status !== 'hidden')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    return NextResponse.json({
      success: true,
      postId: post.id,
      views: post.views || 0,
      reactions: post.reactions || { like: 0, love: 0, insightful: 0 },
      comments,
      commentsCount: comments.length,
    })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params
    const body = await req.json().catch(() => ({}))
    const action = String(body.action || 'comment')

    if (!['view', 'react', 'comment'].includes(action)) {
      return NextResponse.json({ success: false, error: 'Invalid engagement action' }, { status: 400 })
    }

    if (action === 'comment') {
      const text = String(body.text || '').trim()
      if (!text || text.length < 2) {
        return NextResponse.json({ success: false, error: 'Please write at least 2 characters.' }, { status: 400 })
      }
      if (text.length > 800) {
        return NextResponse.json({ success: false, error: 'Comment max length is 800 characters.' }, { status: 400 })
      }
      const lower = text.toLowerCase()
      if (['http://', 'https://', 'bit.ly', 't.me', 'telegram.me'].some((w) => lower.includes(w))) {
        return NextResponse.json({ success: false, error: 'External links are not allowed in reader comments.' }, { status: 400 })
      }
    }

    let found = false
    let resultPayload: Record<string, any> = {}

    await mutateStore((store) => {
      if (!Array.isArray(store.news)) store.news = []
      ensureSeededIfNeeded(store.news)

      const post = store.news.find((p) => p.slug === slug || p.id === slug)
      if (!post) return
      found = true

      if (action === 'view') {
        post.views = (Number(post.views) || 0) + 1
        resultPayload = { views: post.views }
        return
      }

      if (action === 'react') {
        const key = body.reaction as 'like' | 'love' | 'insightful'
        if (!['like', 'love', 'insightful'].includes(key)) return
        if (!post.reactions) post.reactions = { like: 0, love: 0, insightful: 0 }
        post.reactions[key] = (Number(post.reactions[key]) || 0) + 1
        resultPayload = { reactions: post.reactions }
        return
      }

      if (action === 'comment') {
        if (post.allowComments === false) return
        const authorName = String(body.authorName || 'Citizen Reader').trim().slice(0, 50) || 'Citizen Reader'
        const comment: PostComment = {
          id: `cm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          postId: post.id,
          authorName,
          text: String(body.text).trim(),
          createdAt: new Date().toISOString(),
          status: 'published',
        }
        if (!Array.isArray(post.comments)) post.comments = []
        post.comments.unshift(comment)
        const visible = post.comments.filter((c) => c.status !== 'hidden')
        resultPayload = { comment, comments: visible, commentsCount: visible.length }
      }
    })

    if (!found) {
      return NextResponse.json({ success: false, error: 'Post not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, ...resultPayload })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
