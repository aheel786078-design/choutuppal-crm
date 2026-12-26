'use client'

import React, { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Newspaper,
  BookOpen,
  Calendar,
  Eye,
  Clock,
  MessageSquare,
  Search,
  Tag,
  Share2,
  ArrowLeft,
  ArrowRight,
  Flame,
  Sparkles,
  User,
  X,
} from 'lucide-react'
import type { NewsItem } from '@/lib/types'
import { getPostType, getPostUrl } from '@/lib/blog-utils'
import { pickTopicNewsImage } from '@/lib/news-images'
import { sanitizeImageUrl } from '@/lib/utils'
import { useDebounce } from '@/hooks/use-debounce'

interface WpFeedViewProps {
  posts: NewsItem[]
  mode: 'news' | 'blog'
  initialCategory?: string
  initialTag?: string
  initialQuery?: string
}

export function WpFeedView({
  posts,
  mode,
  initialCategory = 'All',
  initialTag = '',
  initialQuery = '',
}: WpFeedViewProps) {
  const [scope, setScope] = useState<'all' | 'news' | 'blog'>(mode)
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const debouncedSearch = useDebounce(searchQuery, 250)
  const [selectedCategory, setSelectedCategory] = useState(initialCategory)
  const [selectedTag, setSelectedTag] = useState(initialTag)
  const [failedImages, setFailedImages] = useState<Record<string, string>>({})

  const getCardImageSrc = (post: NewsItem) =>
    failedImages[post.id] || sanitizeImageUrl(post.coverImage)

  const handleImgError = (post: NewsItem) => {
    setFailedImages((prev) => {
      if (prev[post.id]) return prev
      return {
        ...prev,
        [post.id]: pickTopicNewsImage({
          title: post.title,
          summary: post.summary,
          category: post.category,
          id: `${post.id}_fallback`,
        }),
      }
    })
  }

  const scopedPosts = useMemo(() => {
    if (scope === 'all') return posts
    const match = posts.filter((p) => getPostType(p) === scope)
    return match.length > 0 ? match : posts
  }, [posts, scope])

  const categoriesWithCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of scopedPosts) {
      const cat = p.category || 'Local News'
      counts.set(cat, (counts.get(cat) || 0) + 1)
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])
  }, [scopedPosts])

  const tagCloud = useMemo(() => {
    const counts = new Map<string, number>()
    for (const p of posts) {
      for (const t of p.tags || []) {
        counts.set(t, (counts.get(t) || 0) + 1)
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 16)
  }, [posts])

  const popularPosts = useMemo(() => {
    return [...posts].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5)
  }, [posts])

  const filteredPosts = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    return scopedPosts.filter((p) => {
      if (selectedCategory !== 'All' && (p.category || 'Local News') !== selectedCategory) {
        return false
      }
      if (selectedTag) {
        const hasTag = (p.tags || []).some((t) => t.toLowerCase() === selectedTag.toLowerCase())
        if (!hasTag) return false
      }
      if (q) {
        const hay = `${p.title} ${p.teluguTitle || ''} ${p.summary} ${p.category} ${(p.tags || []).join(' ')} ${p.authorName || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [scopedPosts, selectedCategory, selectedTag, debouncedSearch])

  const hasActiveFilters = Boolean(searchQuery.trim() || selectedCategory !== 'All' || selectedTag)
  const featuredPost = !hasActiveFilters && filteredPosts.length > 0 ? filteredPosts[0] : null
  const gridPosts = featuredPost ? filteredPosts.slice(1) : filteredPosts

  const isBlogMode = scope === 'blog'

  return (
    <div className="min-h-screen bg-slate-50/70 pb-12">
      {/* WordPress Editorial Masthead */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 text-white py-9 sm:py-11 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-200 hover:text-white transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
            </Link>

            {/* WordPress Post-Type Switcher */}
            <div className="inline-flex items-center bg-white/10 backdrop-blur-sm p-1 rounded-xl border border-white/15">
              <button
                type="button"
                onClick={() => {
                  setScope('news')
                  setSelectedCategory('All')
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  scope === 'news' ? 'bg-white text-slate-900 shadow-sm' : 'text-blue-100 hover:text-white'
                }`}
              >
                <Newspaper className="w-3.5 h-3.5" />
                <span>News</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setScope('blog')
                  setSelectedCategory('All')
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  scope === 'blog' ? 'bg-amber-400 text-slate-950 shadow-sm' : 'text-blue-100 hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Blogs &amp; Guides</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setScope('all')
                  setSelectedCategory('All')
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  scope === 'all' ? 'bg-emerald-500 text-white shadow-sm' : 'text-blue-100 hover:text-white'
                }`}
              >
                All ({posts.length})
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded shadow-sm">
              {isBlogMode ? 'Choutuppal Journal & Local Guides' : scope === 'all' ? 'Editorial Hub' : 'Choutuppal Newsroom'}
            </span>
            <span className="text-[11px] text-blue-200 font-medium">
              {filteredPosts.length} {filteredPosts.length === 1 ? 'article' : 'articles'}
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black mt-2 tracking-tight">
            {isBlogMode
              ? 'చౌటుప్పల్ బ్లాగ్స్ & లోకల్ గైడ్స్ (Blogs & Guides)'
              : scope === 'all'
                ? 'చౌటుప్పల్ న్యూస్ & బ్లాగ్ పోర్టల్ (News & Blogs)'
                : 'చౌటుప్పల్ తాజా వార్తలు (News & Updates)'}
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-blue-100/90 max-w-2xl leading-relaxed">
            {isBlogMode
              ? 'In-depth NH-65 real estate guides, local business growth strategies, municipal insights, and citizen handbooks.'
              : 'Verified town headlines, municipal announcements, traffic & civic updates across Choutuppal Mandal.'}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-6 sm:mt-8 space-y-6">
        {/* Category Filter Strip */}
        <div className="flex flex-wrap items-center gap-2 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-sm">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
              selectedCategory === 'All'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Categories ({scopedPosts.length})
          </button>
          {categoriesWithCounts.map(([cat, count]) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                selectedCategory === cat
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat} <span className="opacity-70">({count})</span>
            </button>
          ))}

          {selectedTag && (
            <button
              type="button"
              onClick={() => setSelectedTag('')}
              className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold hover:bg-amber-200"
            >
              <span>Tag: #{selectedTag}</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Featured Hero Post */}
        {featuredPost && (
          <article className="bg-white rounded-3xl overflow-hidden border border-slate-200/90 shadow-sm hover:shadow-md transition grid grid-cols-1 lg:grid-cols-12">
            <Link
              href={getPostUrl(featuredPost)}
              className="lg:col-span-6 relative min-h-[240px] sm:min-h-[320px] bg-slate-100 overflow-hidden group"
            >
              <Image
                src={getCardImageSrc(featuredPost)}
                alt={featuredPost.title}
                fill
                onError={() => handleImgError(featuredPost)}
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute top-3 left-3 flex items-center gap-1.5">
                <span className="bg-amber-400 text-slate-950 text-[10px] font-black uppercase px-2.5 py-1 rounded-lg shadow-sm flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Featured
                </span>
                <span className="bg-blue-600 text-white text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg shadow-sm">
                  {featuredPost.category}
                </span>
              </div>
            </Link>

            <div className="lg:col-span-6 p-5 sm:p-8 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                    <User className="w-3.5 h-3.5 text-blue-600" />
                    {featuredPost.authorName || 'Choutuppal Editorial Team'}
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-amber-500" />
                    {new Date(featuredPost.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                    <Clock className="w-3.5 h-3.5" />
                    {featuredPost.readingTimeMinutes || 3} min read
                  </span>
                </div>

                <Link href={getPostUrl(featuredPost)}>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug hover:text-blue-700 transition">
                    {featuredPost.title}
                  </h2>
                </Link>

                {featuredPost.teluguTitle && (
                  <p className="font-telugu text-sm text-blue-800 font-semibold">
                    {featuredPost.teluguTitle}
                  </p>
                )}

                <p className="text-sm text-slate-600 leading-relaxed line-clamp-3">
                  {featuredPost.summary}
                </p>

                {featuredPost.tags && featuredPost.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {featuredPost.tags.slice(0, 4).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setSelectedTag(t)}
                        className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700 transition"
                      >
                        #{t}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-5 mt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> {(featuredPost.views || 0).toLocaleString()} reads
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageSquare className="w-3.5 h-3.5" /> {(featuredPost.comments || []).filter((c) => c.status !== 'hidden').length} comments
                  </span>
                </div>

                <Link
                  href={getPostUrl(featuredPost)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition"
                >
                  <span>Read Full Article</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </article>
        )}

        {/* WordPress 2-Column Magazine Feed + Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Articles Column */}
          <div className="lg:col-span-8 space-y-6">
            {filteredPosts.length === 0 ? (
              <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 shadow-sm space-y-3">
                <BookOpen className="h-10 w-10 text-blue-500 mx-auto" />
                <h3 className="text-base font-bold text-slate-800">No matching posts found</h3>
                <p className="text-xs text-slate-500">Try clearing filters or searching another keyword.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setSelectedCategory('All')
                    setSelectedTag('')
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
                >
                  Reset Filters
                </button>
              </div>
            ) : gridPosts.length === 0 && featuredPost ? (
              <div className="bg-white rounded-2xl p-5 border border-slate-200 text-center text-xs text-slate-500">
                Showing the featured post above. Check other categories or switch to All Posts for more stories.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {gridPosts.map((item) => {
                  const postUrl = getPostUrl(item)
                  const typeLabel = getPostType(item) === 'blog' ? 'Blog Guide' : 'News'
                  const commentCount = (item.comments || []).filter((c) => c.status !== 'hidden').length

                  return (
                    <article
                      key={item.id}
                      className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200/90 hover:border-blue-200 hover:shadow-md transition flex flex-col justify-between"
                    >
                      <div>
                        <Link
                          href={postUrl}
                          className="block relative h-48 w-full bg-slate-100 group overflow-hidden"
                        >
                          <Image
                            src={getCardImageSrc(item)}
                            alt={item.title}
                            fill
                            onError={() => handleImgError(item)}
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                            <span
                              className={`text-[10px] font-black uppercase px-2 py-0.5 rounded shadow-sm ${
                                getPostType(item) === 'blog'
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-blue-600 text-white'
                              }`}
                            >
                              {typeLabel}
                            </span>
                            <span className="bg-slate-900/75 text-white text-[10px] font-bold px-2 py-0.5 rounded backdrop-blur-sm">
                              {item.category}
                            </span>
                          </div>
                        </Link>

                        <div className="p-4 sm:p-5">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 mb-2">
                            <span className="inline-flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-amber-500" />
                              {new Date(item.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                              <Clock className="h-3 w-3" />
                              {item.readingTimeMinutes || 2} min
                            </span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-1">
                              <Eye className="h-3 w-3" />
                              {(item.views || 0).toLocaleString()}
                            </span>
                          </div>

                          <Link href={postUrl}>
                            <h2 className="font-extrabold text-slate-900 text-base leading-snug line-clamp-2 hover:text-blue-600 transition">
                              {item.title}
                            </h2>
                          </Link>

                          {item.teluguTitle && (
                            <h3 className="font-telugu text-xs text-slate-600 font-semibold mt-1 line-clamp-1">
                              {item.teluguTitle}
                            </h3>
                          )}

                          <p className="text-xs text-slate-500 mt-2 line-clamp-3 leading-relaxed">
                            {item.summary}
                          </p>
                        </div>
                      </div>

                      <div className="px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/50">
                        <div className="flex items-center gap-3 text-[11px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3 w-3" /> {commentCount}
                          </span>
                          <a
                            href={`https://wa.me/?text=${encodeURIComponent(`Read "${item.title}" on https://choutuppal.in${postUrl}`)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-emerald-600 inline-flex items-center gap-1 font-semibold transition"
                          >
                            <Share2 className="h-3 w-3" /> Share
                          </a>
                        </div>

                        <Link
                          href={postUrl}
                          className="text-xs font-black text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
                        >
                          Read Story <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </div>

          {/* WordPress Sidebar Widgets */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
            {/* Search Widget */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <Search className="w-4 h-4 text-blue-600" />
                Search Posts
              </h3>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Choutuppal news or guides..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Popular Posts Widget */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm space-y-3.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-500" />
                Popular Posts
              </h3>
              <div className="space-y-3 divide-y divide-slate-100">
                {popularPosts.map((p, idx) => (
                  <Link
                    key={p.id}
                    href={getPostUrl(p)}
                    className={`flex items-start gap-3 group ${idx > 0 ? 'pt-3' : ''}`}
                  >
                    <div className="relative w-14 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                      <Image
                        src={getCardImageSrc(p)}
                        alt={p.title}
                        fill
                        onError={() => handleImgError(p)}
                        className="object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 line-clamp-2 group-hover:text-blue-600 transition">
                        {p.title}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1">
                        {p.views.toLocaleString()} reads • {p.readingTimeMinutes || 2} min
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Tag Cloud Widget */}
            {tagCloud.length > 0 && (
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-sm space-y-3">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                  <Tag className="w-4 h-4 text-emerald-600" />
                  Topics &amp; Tags
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {tagCloud.map(([tag, count]) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setSelectedTag(selectedTag === tag ? '' : tag)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                        selectedTag === tag
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                      }`}
                    >
                      #{tag} <span className="opacity-60">({count})</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Submit Local News CTA */}
            <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-2xl p-5 shadow-sm space-y-2.5">
              <h3 className="text-sm font-black">Have Choutuppal News or a Story?</h3>
              <p className="text-xs text-blue-100 leading-relaxed">
                Send local announcements, events, or community photos — verified stories get featured on Choutuppal App &amp; WhatsApp.
              </p>
              <Link
                href="/community"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition"
              >
                <span>Submit Story / Tip</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
