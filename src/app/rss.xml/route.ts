import { NextResponse } from 'next/server'
import { loadStore } from '@/lib/store'
import { getResolvedPosts, getPostUrl, isPostPublished } from '@/lib/blog-utils'
import { restoreEditorialFromSupabase } from '@/lib/editorial-automation'

export const dynamic = 'force-dynamic'

function escapeXml(str?: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export async function GET() {
  const store = loadStore()
  await restoreEditorialFromSupabase(store)

  const posts = getResolvedPosts(store.news || [])
    .filter((p) => isPostPublished(p))
    .slice(0, 30)

  const itemsXml = posts
    .map((post) => {
      const link = `https://choutuppal.in${getPostUrl(post)}`
      const pubDate = new Date(post.publishedAt || post.createdAt || Date.now()).toUTCString()
      const img = post.coverImage?.startsWith('http')
        ? post.coverImage
        : `https://choutuppal.in${post.coverImage || '/assets/choutuppal-app-banner.jpg'}`
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <category>${escapeXml(post.category || 'Choutuppal')}</category>
      <description>${escapeXml(post.summary || post.title)}</description>
      <enclosure url="${escapeXml(img)}" type="image/jpeg" />
    </item>`
    })
    .join('\n')

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Choutuppal App — Local News &amp; Blogs</title>
    <link>https://choutuppal.in</link>
    <description>Latest local news, guides, jobs &amp; updates from Choutuppal, Yadadri Bhuvanagiri, Telangana.</description>
    <language>te-IN</language>
    <atom:link href="https://choutuppal.in/rss.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`

  return new NextResponse(rss, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  })
}
