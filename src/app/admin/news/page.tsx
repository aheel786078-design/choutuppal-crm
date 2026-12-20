'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Newspaper,
  BookOpen,
  Search,
  Eye,
  Trash2,
  Edit,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MessageSquare,
  Sparkles,
  Plus,
} from 'lucide-react'
import { AdminHeader } from '@/components/admin/admin-header'
import { WpPostEditor } from '@/components/admin/wp-post-editor'
import { EditorialAutomationPanel } from '@/components/admin/editorial-automation-panel'
import type { NewsItem } from '@/lib/types'
import { BLOG_CATEGORIES, getPostType, getPostUrl, isPostPublished } from '@/lib/blog-utils'

export default function NewsAdminPage() {
  const [posts, setPosts] = useState<NewsItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionMsg, setActionMsg] = useState<string | null>(null)

  const [filterTab, setFilterTab] = useState<'all' | 'published' | 'draft' | 'news' | 'blog'>('all')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')

  const [editorMode, setEditorMode] = useState<'list' | 'edit'>('list')
  const [editingPost, setEditingPost] = useState<NewsItem | null>(null)

  const fetchPosts = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch('/api/admin/content')
      const data = await res.json()
      if (data.success) {
        setPosts(data.news || [])
      } else {
        setError(data.error || 'Failed to load posts')
      }
    } catch (err: any) {
      setError(err.message || 'Network error loading posts')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPosts()
  }, [])

  const counts = useMemo(() => {
    return {
      all: posts.length,
      published: posts.filter((p) => isPostPublished(p)).length,
      draft: posts.filter((p) => !isPostPublished(p)).length,
      news: posts.filter((p) => getPostType(p) === 'news').length,
      blog: posts.filter((p) => getPostType(p) === 'blog').length,
    }
  }, [posts])

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return posts.filter((p) => {
      if (filterTab === 'published' && !isPostPublished(p)) return false
      if (filterTab === 'draft' && isPostPublished(p)) return false
      if (filterTab === 'news' && getPostType(p) !== 'news') return false
      if (filterTab === 'blog' && getPostType(p) !== 'blog') return false
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false
      if (q) {
        const hay = `${p.title} ${p.teluguTitle || ''} ${p.category} ${(p.tags || []).join(' ')} ${p.authorName || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [posts, filterTab, categoryFilter, searchQuery])

  const handleTogglePublish = async (id: string) => {
    try {
      setError(null)
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'news', id, action: 'toggle' }),
      })
      const data = await res.json()
      if (data.success) {
        fetchPosts()
      } else {
        setError(data.error || 'Failed to update status')
      }
    } catch (err: any) {
      setError(err.message || 'Network error updating status')
    }
  }

  const handleToggleFeatured = async (item: NewsItem) => {
    try {
      setError(null)
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'news',
          action: 'update',
          id: item.id,
          item: {
            ...item,
            featured: !item.featured,
          },
        }),
      })
      const data = await res.json()
      if (data.success) {
        fetchPosts()
      }
    } catch {
      // ignore
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Move this post to trash (permanently delete)?')) return
    try {
      setError(null)
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'news', id, action: 'delete' }),
      })
      const data = await res.json()
      if (data.success) {
        setPosts((prev) => prev.filter((n) => n.id !== id))
        setActionMsg('Post deleted.')
        setTimeout(() => setActionMsg(null), 3000)
      } else {
        setError(data.error || 'Failed to delete post')
      }
    } catch (err: any) {
      setError(err.message || 'Network error deleting post')
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <AdminHeader
        title="WordPress News & Blog CMS"
        subtitle="Write rich News articles & Local Guides with Visual/HTML Editor, Categories, Tags, SEO & Reader Comments"
        onAddClick={() => {
          setEditingPost(null)
          setEditorMode('edit')
        }}
        addLabel="New Post"
      />

      <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto w-full">
        {actionMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{actionMsg}</span>
          </div>
        )}

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-2.5 rounded-xl text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600" />
              <span>{error}</span>
            </div>
            <button type="button" onClick={fetchPosts} className="underline text-[11px] font-semibold">
              Retry
            </button>
          </div>
        )}

        {editorMode === 'edit' ? (
          <WpPostEditor
            initialPost={editingPost}
            onCancel={() => {
              setEditorMode('list')
              setEditingPost(null)
            }}
            onSaved={(_saved, msg) => {
              setActionMsg(msg)
              setTimeout(() => setActionMsg(null), 3500)
              setEditorMode('list')
              setEditingPost(null)
              fetchPosts()
            }}
          />
        ) : (
          <>
            <EditorialAutomationPanel onPostsUpdated={fetchPosts} />

            {/* WordPress Filter Tabs + Search */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['all', `All (${counts.all})`],
                      ['published', `Published (${counts.published})`],
                      ['draft', `Drafts (${counts.draft})`],
                      ['news', `News (${counts.news})`],
                      ['blog', `Blogs & Guides (${counts.blog})`],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFilterTab(key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                        filterTab === key
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href="/blog"
                    target="_blank"
                    className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-bold inline-flex items-center gap-1 hover:bg-amber-100"
                  >
                    <BookOpen className="w-3.5 h-3.5" /> View /blog
                  </Link>
                  <Link
                    href="/news"
                    target="_blank"
                    className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold inline-flex items-center gap-1 hover:bg-blue-100"
                  >
                    <Newspaper className="w-3.5 h-3.5" /> View /news
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPost(null)
                      setEditorMode('edit')
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" /> Write Post
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2 relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search posts by title, tag, author..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                >
                  <option value="All">All Categories</option>
                  {BLOG_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* WordPress All Posts Table/List */}
            <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
              {loading ? (
                <div className="flex flex-col items-center justify-center p-14 text-slate-500 space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                  <span className="text-xs">Loading WordPress posts...</span>
                </div>
              ) : filteredPosts.length === 0 ? (
                <div className="p-12 text-center text-slate-500 text-xs space-y-2">
                  <p>No posts match your current filters.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPost(null)
                      setEditorMode('edit')
                    }}
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs"
                  >
                    + Create First Post
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {filteredPosts.map((item) => {
                    const published = isPostPublished(item)
                    const isBlog = getPostType(item) === 'blog'
                    const commentCount = (item.comments || []).length
                    const liveHref = getPostUrl(item)

                    return (
                      <div
                        key={item.id}
                        className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70 transition"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="w-20 h-14 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.coverImage}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          </div>

                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                                  isBlog ? 'bg-amber-400 text-slate-950' : 'bg-blue-600 text-white'
                                }`}
                              >
                                {isBlog ? 'Blog' : 'News'}
                              </span>
                              <span
                                className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                                  published
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : 'bg-slate-100 text-slate-700 border border-slate-200'
                                }`}
                              >
                                {published ? 'Published' : 'Draft'}
                              </span>
                              {item.featured && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                                  ★ Featured
                                </span>
                              )}
                              <span className="text-[10px] font-semibold text-slate-500">
                                {item.category}
                              </span>
                              {item.automationSource === 'daily_news_auto' && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                  Auto Daily
                                </span>
                              )}
                              {item.automationSource === 'weekly_blog_auto' && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                                  Auto Weekly
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setEditingPost(item)
                                setEditorMode('edit')
                              }}
                              className="text-left font-bold text-xs sm:text-sm text-slate-900 hover:text-blue-600 line-clamp-1 block"
                            >
                              {item.title}
                            </button>

                            <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-500">
                              <span>By {item.authorName || 'Editorial Team'}</span>
                              <span>•</span>
                              <span>{item.readingTimeMinutes || 2} min read</span>
                              <span>•</span>
                              <span className="inline-flex items-center gap-1">
                                <Eye className="w-3 h-3" /> {(item.views || 0).toLocaleString()}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <MessageSquare className="w-3 h-3" /> {commentCount}
                              </span>
                              {(item.tags || []).slice(0, 3).map((t) => (
                                <span key={t} className="text-blue-600">
                                  #{t}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleFeatured(item)}
                            className={`p-1.5 rounded-lg border transition ${
                              item.featured
                                ? 'bg-amber-50 border-amber-300 text-amber-600'
                                : 'bg-white border-slate-200 text-slate-400 hover:text-amber-600'
                            }`}
                            title="Toggle Featured Hero"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleTogglePublish(item.id)}
                            className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition"
                          >
                            {published ? 'Set Draft' : 'Publish'}
                          </button>

                          <Link
                            href={liveHref}
                            target="_blank"
                            className="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 transition"
                            title="View Live Post"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingPost(item)
                              setEditorMode('edit')
                            }}
                            className="px-2.5 py-1 text-blue-700 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1 transition"
                          >
                            <Edit className="w-3 h-3" /> Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 text-rose-600 hover:text-rose-700 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 transition"
                            title="Delete Post"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
