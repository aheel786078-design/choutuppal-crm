import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Clock,
  Eye,
  ListTree,
  Newspaper,
  BookOpen,
  Tag,
  User,
} from 'lucide-react'
import type { NewsItem } from '@/lib/types'
import {
  extractTableOfContents,
  getPostType,
  getPostUrl,
  sanitizeRichHtml,
} from '@/lib/blog-utils'
import { sanitizeImageUrl } from '@/lib/utils'
import { PostEngagement } from './post-engagement'

interface WpArticleViewProps {
  article: NewsItem
  allPosts: NewsItem[]
}

export function WpArticleView({ article, allPosts }: WpArticleViewProps) {
  const isBlog = getPostType(article) === 'blog'
  const indexPath = isBlog ? '/blog' : '/news'
  const indexLabel = isBlog ? 'Blogs & Guides' : 'Latest News'
  const articlePath = getPostUrl(article)

  const sanitizedHtml = sanitizeRichHtml(article.content || article.summary)
  const toc = extractTableOfContents(sanitizedHtml)

  const sameFeed = allPosts.filter((p) => p.id !== article.id)
  const currentIdx = allPosts.findIndex((p) => p.id === article.id)
  const prevPost = currentIdx > 0 ? allPosts[currentIdx - 1] : null
  const nextPost = currentIdx >= 0 && currentIdx < allPosts.length - 1 ? allPosts[currentIdx + 1] : null

  const relatedPosts = sameFeed
    .filter(
      (p) =>
        p.category === article.category ||
        (p.tags || []).some((t) => (article.tags || []).includes(t))
    )
    .slice(0, 3)

  const fallbackRelated = relatedPosts.length > 0 ? relatedPosts : sameFeed.slice(0, 3)

  return (
    <div className="min-h-screen bg-slate-50/70 pb-12">
      {/* Top Breadcrumbs Bar */}
      <div className="bg-white border-b border-slate-200 py-3 px-4 sm:px-6 lg:px-8 shadow-sm">
        <div className="mx-auto max-w-5xl flex flex-wrap items-center justify-between gap-2 text-xs">
          <nav className="flex flex-wrap items-center gap-1.5 text-slate-500">
            <Link href="/" className="hover:text-blue-600 font-semibold">
              Home
            </Link>
            <span>/</span>
            <Link href={indexPath} className="hover:text-blue-600 font-semibold">
              {indexLabel}
            </Link>
            <span>/</span>
            <span className="text-slate-800 font-bold truncate max-w-[200px] sm:max-w-xs">
              {article.category}
            </span>
          </nav>

          <Link
            href={indexPath}
            className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-bold"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All {indexLabel}
          </Link>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 mt-6 space-y-6">
        <article className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-200 p-5 sm:p-10 space-y-6">
          {/* Editorial Badges & Meta */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={`font-black uppercase px-2.5 py-0.5 rounded-md text-[10px] inline-flex items-center gap-1 ${
                  isBlog ? 'bg-amber-400 text-slate-950' : 'bg-blue-600 text-white'
                }`}
              >
                {isBlog ? <BookOpen className="w-3 h-3" /> : <Newspaper className="w-3 h-3" />}
                {isBlog ? 'Blog Guide' : 'News'}
              </span>
              <span className="bg-slate-100 text-slate-700 font-bold px-2.5 py-0.5 rounded-md text-[11px]">
                {article.category}
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 leading-tight tracking-tight">
              {article.title}
            </h1>

            {article.teluguTitle && (
              <h2 className="font-telugu text-base sm:text-lg text-blue-800 font-bold leading-snug">
                {article.teluguTitle}
              </h2>
            )}

            {/* WordPress Author + Publish Meta Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs text-slate-500">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-black text-xs flex items-center justify-center shrink-0">
                  {(article.authorName || 'C').charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-bold text-slate-900 text-xs">
                    {article.authorName || 'Choutuppal Editorial Team'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {article.authorRole || (isBlog ? 'Local Guide Editor' : 'Town Correspondent')}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-amber-500" />
                  {new Date(article.publishedAt || article.createdAt || Date.now()).toLocaleDateString(
                    'en-IN',
                    { day: 'numeric', month: 'short', year: 'numeric' }
                  )}
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <Clock className="h-3.5 w-3.5" />
                  {article.readingTimeMinutes || 3} min read
                </span>
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3.5 w-3.5" />
                  {(article.views || 0).toLocaleString()} views
                </span>
              </div>
            </div>
          </div>

          {/* Featured Image */}
          <div className="relative h-60 sm:h-96 w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/70">
            {article.coverImage ? (
              <Image
                src={sanitizeImageUrl(article.coverImage)}
                alt={article.title}
                fill
                className="object-cover"
                priority
              />
            ) : (
              <div className="grid h-full w-full place-items-center gradient-brand">
                <Newspaper className="h-12 w-12 text-white/90" />
              </div>
            )}
          </div>

          {/* Lead Excerpt */}
          {article.summary && (
            <p className="text-sm sm:text-base font-medium text-slate-700 bg-blue-50/60 border-l-4 border-blue-600 px-4 py-3 rounded-r-xl leading-relaxed">
              {article.summary}
            </p>
          )}

          {/* Auto Table of Contents */}
          {toc.length >= 2 && (
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-slate-800">
                <ListTree className="w-4 h-4 text-blue-600" />
                <span>Table of Contents</span>
              </div>
              <ul className="space-y-1.5 text-xs">
                {toc.map((h) => (
                  <li key={h.id} className={h.level === 3 ? 'pl-4' : ''}>
                    <a
                      href={`#${h.id}`}
                      className="text-blue-700 hover:text-blue-900 hover:underline font-medium"
                    >
                      {h.level === 3 ? '↳ ' : '• '}
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Rich WordPress Body Content */}
          <div
            className="text-slate-800 text-sm sm:text-base leading-relaxed space-y-4
              [&_h2]:text-xl [&_h2]:sm:text-2xl [&_h2]:font-black [&_h2]:text-slate-900 [&_h2]:mt-7 [&_h2]:mb-3 [&_h2]:scroll-mt-20
              [&_h3]:text-lg [&_h3]:font-extrabold [&_h3]:text-slate-900 [&_h3]:mt-5 [&_h3]:mb-2 [&_h3]:scroll-mt-20
              [&_p]:leading-relaxed [&_p]:text-slate-700
              [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_ul]:text-slate-700
              [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2 [&_ol]:text-slate-700
              [&_li]:leading-relaxed
              [&_blockquote]:border-l-4 [&_blockquote]:border-amber-500 [&_blockquote]:bg-amber-50/70 [&_blockquote]:px-4 [&_blockquote]:py-3 [&_blockquote]:rounded-r-xl [&_blockquote]:italic [&_blockquote]:text-slate-800
              [&_a]:text-blue-600 [&_a]:underline [&_a]:font-semibold hover:[&_a]:text-blue-800
              [&_img]:rounded-2xl [&_img]:border [&_img]:border-slate-200 [&_img]:my-4 [&_img]:w-full [&_img]:max-h-[460px] [&_img]:object-cover
              [&_figcaption]:text-xs [&_figcaption]:text-slate-500 [&_figcaption]:text-center [&_figcaption]:mt-1.5
              [&_code]:bg-slate-100 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_code]:text-xs [&_code]:font-mono
              [&_hr]:border-slate-200 [&_hr]:my-6"
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
          />

          {/* Tags Row */}
          {article.tags && article.tags.length > 0 && (
            <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500 inline-flex items-center gap-1 mr-1">
                <Tag className="w-3.5 h-3.5" /> Tags:
              </span>
              {article.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`${indexPath}?tag=${encodeURIComponent(tag)}`}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-semibold transition"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}

          {/* Author Bio Box */}
          <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4 sm:p-5 flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-black text-sm flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-blue-600">Written By</p>
              <h4 className="text-sm font-black text-slate-900">
                {article.authorName || 'Choutuppal Editorial Team'}
              </h4>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                {article.authorRole || 'Community & Local Desk'} — Covering verified updates, town development, NH-65 insights, and local guides for Choutuppal Mandal.
              </p>
            </div>
          </div>
        </article>

        {/* Interactive Views, Reactions & Reader Comments */}
        <PostEngagement
          slug={article.slug || article.id}
          initialViews={article.views || 0}
          initialReactions={article.reactions || { like: 0, love: 0, insightful: 0 }}
          initialComments={article.comments || []}
          allowComments={article.allowComments !== false}
          shareTitle={article.title}
          sharePath={articlePath}
        />

        {/* Prev / Next Post Navigation */}
        {(prevPost || nextPost) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {prevPost ? (
              <Link
                href={getPostUrl(prevPost)}
                className="bg-white rounded-2xl p-4 border border-slate-200 hover:border-blue-300 shadow-sm transition group"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1">
                  <ArrowLeft className="w-3 h-3" /> Previous Post
                </span>
                <p className="text-xs sm:text-sm font-bold text-slate-900 mt-1 line-clamp-2 group-hover:text-blue-600">
                  {prevPost.title}
                </p>
              </Link>
            ) : (
              <div />
            )}
            {nextPost && (
              <Link
                href={getPostUrl(nextPost)}
                className="bg-white rounded-2xl p-4 border border-slate-200 hover:border-blue-300 shadow-sm transition text-right group"
              >
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1 justify-end">
                  Next Post <ArrowRight className="w-3 h-3" />
                </span>
                <p className="text-xs sm:text-sm font-bold text-slate-900 mt-1 line-clamp-2 group-hover:text-blue-600">
                  {nextPost.title}
                </p>
              </Link>
            )}
          </div>
        )}

        {/* Related Posts */}
        {fallbackRelated.length > 0 && (
          <section className="space-y-3 pt-2">
            <h3 className="text-base font-black text-slate-900">Related Articles &amp; Guides</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {fallbackRelated.map((rel) => (
                <Link
                  key={rel.id}
                  href={getPostUrl(rel)}
                  className="bg-white rounded-2xl overflow-hidden border border-slate-200 hover:border-blue-300 shadow-sm transition group flex flex-col"
                >
                  <div className="relative h-36 bg-slate-100">
                    <Image
                      src={sanitizeImageUrl(rel.coverImage)}
                      alt={rel.title}
                      fill
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-2 left-2 bg-slate-900/75 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                      {rel.category}
                    </span>
                  </div>
                  <div className="p-3.5">
                    <p className="text-xs font-bold text-slate-900 line-clamp-2 group-hover:text-blue-600">
                      {rel.title}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1.5">
                      {rel.readingTimeMinutes || 2} min read
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
