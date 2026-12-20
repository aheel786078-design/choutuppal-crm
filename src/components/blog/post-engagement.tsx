'use client'

import React, { useEffect, useState } from 'react'
import { ThumbsUp, Heart, Flame, MessageSquare, Send, ShieldCheck, Check, Copy } from 'lucide-react'
import type { PostComment } from '@/lib/types'

interface PostEngagementProps {
  slug: string
  initialViews: number
  initialReactions?: { like: number; love: number; insightful: number }
  initialComments?: PostComment[]
  allowComments?: boolean
  shareTitle: string
  sharePath: string
}

export function PostEngagement({
  slug,
  initialViews,
  initialReactions = { like: 0, love: 0, insightful: 0 },
  initialComments = [],
  allowComments = true,
  shareTitle,
  sharePath,
}: PostEngagementProps) {
  const [views, setViews] = useState(initialViews)
  const [reactions, setReactions] = useState(initialReactions)
  const [reactedKeys, setReactedKeys] = useState<Record<string, boolean>>({})
  const [comments, setComments] = useState<PostComment[]>(
    initialComments.filter((c) => c.status !== 'hidden')
  )

  const [authorName, setAuthorName] = useState('')
  const [commentText, setCommentText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [commentError, setCommentError] = useState<string | null>(null)
  const [commentSuccess, setCommentSuccess] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  useEffect(() => {
    try {
      const savedReacts = localStorage.getItem(`wp_react_${slug}`)
      if (savedReacts) {
        setReactedKeys(JSON.parse(savedReacts))
      }

      const viewedKey = `wp_viewed_${slug}`
      if (!sessionStorage.getItem(viewedKey)) {
        sessionStorage.setItem(viewedKey, '1')
        fetch(`/api/posts/${encodeURIComponent(slug)}/engage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'view' }),
        })
          .then((r) => r.json())
          .then((d) => {
            if (d?.success && typeof d.views === 'number') setViews(d.views)
          })
          .catch(() => {})
      }
    } catch {
      // ignore storage errors
    }
  }, [slug])

  const handleReact = async (key: 'like' | 'love' | 'insightful') => {
    if (reactedKeys[key]) return
    const nextKeys = { ...reactedKeys, [key]: true }
    setReactedKeys(nextKeys)
    setReactions((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }))
    try {
      localStorage.setItem(`wp_react_${slug}`, JSON.stringify(nextKeys))
      const res = await fetch(`/api/posts/${encodeURIComponent(slug)}/engage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'react', reaction: key }),
      })
      const data = await res.json()
      if (data?.success && data.reactions) {
        setReactions(data.reactions)
      }
    } catch {
      // optimistic count kept
    }
  }

  const handleCopyLink = async () => {
    const fullUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${sharePath}`
        : `https://choutuppal.in${sharePath}`
    try {
      await navigator.clipboard.writeText(fullUrl)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      // ignore clipboard errors
    }
  }

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!commentText.trim() || commentText.trim().length < 2) {
      setCommentError('Please write at least 2 characters.')
      return
    }
    try {
      setSubmitting(true)
      setCommentError(null)
      setCommentSuccess(false)

      const res = await fetch(`/api/posts/${encodeURIComponent(slug)}/engage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'comment',
          authorName: authorName.trim() || 'Citizen Reader',
          text: commentText.trim(),
        }),
      })
      const data = await res.json()
      if (data.success) {
        if (Array.isArray(data.comments)) {
          setComments(data.comments)
        } else if (data.comment) {
          setComments((prev) => [data.comment, ...prev])
        }
        setCommentText('')
        setCommentSuccess(true)
        setTimeout(() => setCommentSuccess(false), 3000)
      } else {
        setCommentError(data.error || 'Could not post comment.')
      }
    } catch {
      setCommentError('Network error submitting comment.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Reactions & Share Bar */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleReact('like')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 ${
              reactedKeys.like
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
            }`}
          >
            <ThumbsUp className="w-3.5 h-3.5" />
            <span>Useful</span>
            <span className="opacity-80">({reactions.like || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => handleReact('love')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 ${
              reactedKeys.love
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
            }`}
          >
            <Heart className="w-3.5 h-3.5" />
            <span>Love</span>
            <span className="opacity-80">({reactions.love || 0})</span>
          </button>

          <button
            type="button"
            onClick={() => handleReact('insightful')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 ${
              reactedKeys.insightful
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'bg-white text-slate-700 border-slate-200 hover:border-amber-300'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Great Info</span>
            <span className="opacity-80">({reactions.insightful || 0})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-500 mr-1">
            {views.toLocaleString()} views
          </span>
          <button
            type="button"
            onClick={handleCopyLink}
            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5 transition"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Read "${shareTitle}" on https://choutuppal.in${sharePath}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#25D366] hover:bg-[#20ba5a] text-white inline-flex items-center gap-1.5 shadow-sm transition"
          >
            <span>WhatsApp Share</span>
          </a>
        </div>
      </div>

      {/* WordPress Comments Section */}
      {allowComments && (
        <section id="comments" className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-7 space-y-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-blue-600" />
              <span>Reader Comments ({comments.length})</span>
            </h3>
          </div>

          <form onSubmit={handleSubmitComment} className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200/70">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="Your Name (e.g. Suresh / Citizen)"
                maxLength={50}
                className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>
            <textarea
              rows={3}
              required
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write your thoughts or ask a question about this post..."
              maxLength={800}
              className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
            {commentError && <p className="text-xs font-semibold text-rose-600">{commentError}</p>}
            {commentSuccess && (
              <p className="text-xs font-semibold text-emerald-700">Your comment has been published!</p>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Posting...' : 'Post Comment'}</span>
              </button>
            </div>
          </form>

          {comments.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">
              No comments yet. Be the first reader to share your feedback!
            </p>
          ) : (
            <div className="space-y-3">
              {comments.map((c) => (
                <div
                  key={c.id}
                  className={`p-3.5 rounded-xl border ${
                    c.isAdminReply
                      ? 'bg-blue-50/70 border-blue-200 ml-3 sm:ml-6'
                      : 'bg-slate-50/70 border-slate-200/70'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center">
                        {(c.authorName || 'C').charAt(0).toUpperCase()}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{c.authorName}</span>
                      {c.isAdminReply && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                          <ShieldCheck className="w-3 h-3" /> Author
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400">
                      {new Date(c.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed pl-8 whitespace-pre-line">
                    {c.text}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
