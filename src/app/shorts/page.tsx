'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import Script from 'next/script'
import {
  Play,
  Share2,
  Plus,
  ArrowLeft,
  X,
  ExternalLink,
  MessageCircle,
  Eye,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Instagram,
} from 'lucide-react'
import { toast } from 'sonner'
import { WHATSAPP_BOT_NUMBER } from '@/lib/constants'
import { sanitizeImageUrl } from '@/lib/utils'

const FALLBACK_SHORT_THUMBNAIL =
  'https://images.unsplash.com/photo-1582650625119-3a31f8fa2699?w=800&auto=format&fit=crop&q=80'

interface ShortVideo {
  id: string
  title: string
  videoUrl: string
  permalink?: string
  thumbnailUrl: string
  tags: string[]
  views: number
  platform: 'YOUTUBE' | 'INSTAGRAM' | 'DIRECT'
  username?: string
  source?: string
}

function parseVideoSource(
  url: string,
  explicitPlatform?: 'YOUTUBE' | 'INSTAGRAM' | 'DIRECT'
): { platform: 'YOUTUBE' | 'INSTAGRAM' | 'DIRECT'; isEmbedIframe: boolean; embedUrl: string; thumbnail: string } {
  // YouTube Shorts or standard video
  const ytMatch = url.match(/(?:youtube\.com\/(?:shorts\/|watch\?v=)|youtu\.be\/)([\w-]{11})/)
  if (ytMatch) {
    const id = ytMatch[1]
    return {
      platform: 'YOUTUBE',
      isEmbedIframe: true,
      embedUrl: `https://www.youtube.com/embed/${id}?autoplay=1&rel=0`,
      thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    }
  }

  // Instagram Reel or Post permalink (embed iframe)
  const igMatch = url.match(/instagram\.com\/(?:reel|reels|p)\/([\w-]+)/)
  if (igMatch) {
    const id = igMatch[1]
    return {
      platform: 'INSTAGRAM',
      isEmbedIframe: true,
      embedUrl: `https://www.instagram.com/reel/${id}/embed`,
      thumbnail: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800&auto=format&fit=crop&q=80',
    }
  }

  // Direct MP4 / CDN video stream (including synced Instagram Graph API media_url)
  return {
    platform: explicitPlatform || 'DIRECT',
    isEmbedIframe: false,
    embedUrl: url,
    thumbnail: 'https://images.unsplash.com/photo-1582650625119-3a31f8fa2699?w=800&auto=format&fit=crop&q=80',
  }
}

export default function ShortsPage() {
  const [shorts, setShorts] = useState<ShortVideo[]>([])
  const [loading, setLoading] = useState(true)
  const [igUsername, setIgUsername] = useState('choutuppalapp')

  const [activeShort, setActiveShort] = useState<ShortVideo | null>(null)
  const [isSubmitOpen, setIsSubmitOpen] = useState(false)
  const [submitUrl, setSubmitUrl] = useState('')
  const [submitTitle, setSubmitTitle] = useState('')
  const [submitTag, setSubmitTag] = useState('Choutuppal')
  const [submitPhone, setSubmitPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null)
  const [failedThumbnails, setFailedThumbnails] = useState<Record<string, boolean>>({})

  // Load from /api/shorts (triggers Instagram Graph API auto-sync when configured)
  useEffect(() => {
    setLoading(true)
    fetch('/api/shorts', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data?.instagram?.username) {
          setIgUsername(data.instagram.username)
        }
        if ((data.ok || data.success) && Array.isArray(data.shorts)) {
          const mapped: ShortVideo[] = data.shorts.map((s: any) => {
            const parsed = parseVideoSource(s.videoUrl, s.platform)
            return {
              id: s.id,
              title: s.title,
              videoUrl: s.videoUrl,
              permalink: s.permalink,
              thumbnailUrl: s.thumbnailUrl || parsed.thumbnail,
              tags: s.tags || ['Choutuppal'],
              views: s.views || 0,
              platform: parsed.platform,
              username: s.username,
              source: s.source,
            }
          })
          setShorts(mapped)
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  async function handleAddReel(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return

    if (!submitUrl.trim()) {
      const err = 'Please enter Instagram Reel or YouTube Shorts URL'
      setSubmitError(err)
      toast.error(err)
      return
    }

    setSubmitting(true)
    setSubmitError(null)
    setSubmitSuccess(null)

    try {
      const res = await fetch('/api/shorts/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: submitUrl.trim(),
          title: submitTitle.trim() || undefined,
          tag: submitTag.trim() || undefined,
          phone: submitPhone.trim() || undefined,
        }),
      })

      const data = await res.json()

      if (!res.ok || !data.success) {
        const errMsg = data.error || 'Failed to submit reel'
        setSubmitError(errMsg)
        toast.error(errMsg)
        return
      }

      toast.success('Reel submitted! Queued for admin moderation.')
      setSubmitSuccess('Thank you! Your reel has been submitted and queued for moderation. It will appear on the feed once approved.')
      setSubmitUrl('')
      setSubmitTitle('')
      setSubmitPhone('')

      setTimeout(() => {
        setIsSubmitOpen(false)
        setSubmitSuccess(null)
      }, 3500)
    } catch (err: any) {
      const errMsg = err?.message || 'Network error occurred while submitting reel'
      setSubmitError(errMsg)
      toast.error(errMsg)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-6 sm:pb-10">
      <Script src="https://www.instagram.com/embed.js" strategy="lazyOnload" />

      {/* TOP BAR */}
      <div className="bg-white/95 backdrop-blur-md border-b border-slate-200 sticky top-16 z-30 px-4 py-3 shadow-sm">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-slate-500 hover:text-slate-900 transition">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-base sm:text-lg font-black tracking-tight text-slate-900">
                🎬 Choutuppal Reels &amp; Shorts (రీల్స్)
              </h1>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Watch Instagram Reels &amp; YouTube Shorts of Choutuppal events, shops, and culture
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={`https://www.instagram.com/${igUsername}/reels/`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 bg-gradient-to-r from-pink-600 to-purple-600 hover:opacity-95 text-white font-bold text-xs px-3 py-2 rounded-xl shadow-sm transition"
            >
              <Instagram className="h-3.5 w-3.5" />
              <span>@{igUsername}</span>
            </a>
            <button
              type="button"
              onClick={() => setIsSubmitOpen(true)}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-sm transition cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Submit Reel (లింక్ ఇవ్వండి)</span>
            </button>
          </div>
        </div>
      </div>

      {/* FEED GRID */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-6">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-72 sm:h-80 rounded-2xl bg-slate-200/70 animate-pulse" />
            ))}
          </div>
        ) : shorts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-sm space-y-3">
            <Instagram className="h-10 w-10 text-pink-600 mx-auto" />
            <h2 className="text-base font-bold text-slate-800">No Reels or Shorts available yet</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Reels posted on <span className="font-semibold text-slate-700">@{igUsername}</span> sync here automatically once connected, or submit a Reel link directly.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <a
                href={`https://www.instagram.com/${igUsername}/reels/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-gradient-to-r from-pink-600 to-purple-600 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition"
              >
                <Instagram className="h-4 w-4" />
                <span>View @{igUsername} on Instagram</span>
              </a>
              <button
                type="button"
                onClick={() => setIsSubmitOpen(true)}
                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Submit Reel</span>
              </button>
            </div>
          </div>
        ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {shorts.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200/90 hover:border-blue-300 transition shadow-sm hover:shadow-md flex flex-col justify-between group"
            >
              <div
                onClick={() => setActiveShort(item)}
                className="relative h-72 sm:h-80 w-full cursor-pointer bg-slate-100 overflow-hidden"
              >
                <Image
                  src={failedThumbnails[item.id] ? FALLBACK_SHORT_THUMBNAIL : sanitizeImageUrl(item.thumbnailUrl)}
                  alt={item.title}
                  fill
                  className="object-cover group-hover:scale-105 transition duration-500"
                  onError={() =>
                    setFailedThumbnails((prev) => (prev[item.id] ? prev : { ...prev, [item.id]: true }))
                  }
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-slate-950/40" />
                
                {/* PLAY BADGE */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 backdrop-blur-md text-white shadow-xl group-hover:scale-110 transition border border-white/30">
                    <Play className="h-5 w-5 fill-white ml-0.5" />
                  </span>
                </div>

                {/* PLATFORM BADGE */}
                <div className="absolute top-2.5 left-2.5">
                  <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded shadow-sm ${item.platform === 'INSTAGRAM' ? 'bg-gradient-to-r from-pink-600 to-purple-600 text-white' : 'bg-red-600 text-white'}`}>
                    {item.platform}
                  </span>
                </div>

                {/* BOTTOM TITLE & VIEWS */}
                <div className="absolute bottom-3 left-3 right-3">
                  <h3 className="font-extrabold text-white text-xs sm:text-sm line-clamp-2 leading-snug">
                    {item.title}
                  </h3>
                  <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-300">
                    <span className="flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      {item.views.toLocaleString()}
                    </span>
                    {item.tags && item.tags.length > 0 ? (
                      <span className="text-amber-400 font-semibold truncate">#{item.tags[0]}</span>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* ACTION BAR */}
              <div className="p-3 bg-white border-t border-slate-100 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setActiveShort(item)}
                  className="text-blue-600 hover:text-blue-700 font-bold cursor-pointer"
                >
                  Watch Now
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`Check out this Choutuppal Reel: "${item.title}" on https://choutuppal.in/shorts`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-500 hover:text-emerald-600 flex items-center gap-1 transition"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share</span>
                </a>
              </div>
            </div>
          ))}
        </div>
        )}
      </div>

      {/* VIDEO PLAYER MODAL */}
      {activeShort ? (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white rounded-3xl border border-slate-200 shadow-2xl">
            {/* CLOSE BUTTON */}
            <button
              onClick={() => setActiveShort(null)}
              className="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/90 transition"
            >
              <X className="h-5 w-5" />
            </button>

            {/* PLAYER CONTAINER */}
            <div className="relative aspect-[9/16] w-full bg-black flex items-center justify-center">
              {(() => {
                const parsed = parseVideoSource(activeShort.videoUrl, activeShort.platform)
                if (parsed.isEmbedIframe) {
                  return (
                    <iframe
                      src={parsed.embedUrl}
                      title={activeShort.title}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  )
                }
                return (
                  <video
                    src={activeShort.videoUrl}
                    poster={sanitizeImageUrl(activeShort.thumbnailUrl)}
                    controls
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                )
              })()}
            </div>

            {/* INFO UNDER PLAYER */}
            <div className="p-4 bg-white border-t border-slate-100">
              <h2 className="font-black text-sm text-slate-900">{activeShort.title}</h2>
              <div className="mt-3 flex items-center justify-between gap-2 flex-wrap">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`Check out this Choutuppal Reel: "${activeShort.title}" on https://choutuppal.in/shorts`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-2 rounded-xl transition shadow-sm"
                >
                  <MessageCircle className="h-4 w-4" />
                  Share on WhatsApp
                </a>
                <a
                  href={activeShort.permalink || activeShort.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-slate-500 hover:text-slate-900 flex items-center gap-1"
                >
                  <span>{activeShort.platform === 'INSTAGRAM' ? 'Open on Instagram' : 'Open Original'}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* SUBMIT REEL MODAL */}
      {isSubmitOpen ? (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl">
            <button
              onClick={() => {
                setIsSubmitOpen(false)
                setSubmitError(null)
                setSubmitSuccess(null)
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="text-lg font-black text-slate-900">
              Submit Local Reel or Short (రీల్ లింక్ జోడించండి)
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Paste any Instagram Reel link or YouTube Shorts link. Submissions are queued for admin moderation before appearing publicly.
            </p>

            {submitError ? (
              <div className="mt-3 flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-xs p-3 rounded-xl">
                <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            ) : null}

            {submitSuccess ? (
              <div className="mt-3 flex items-start gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3 rounded-xl">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{submitSuccess}</span>
              </div>
            ) : null}

            <form onSubmit={handleAddReel} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Video URL (Instagram Reel or YouTube Shorts) *
                </label>
                <input
                  type="text"
                  required
                  disabled={submitting}
                  placeholder="https://www.instagram.com/reel/... or https://youtube.com/shorts/..."
                  value={submitUrl}
                  onChange={(e) => setSubmitUrl(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Title / Description *
                </label>
                <input
                  type="text"
                  required
                  disabled={submitting}
                  placeholder="e.g. New Supermarket Opening at Choutuppal Bypass"
                  value={submitTitle}
                  onChange={(e) => setSubmitTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tag / Village
                  </label>
                  <input
                    type="text"
                    disabled={submitting}
                    placeholder="e.g. Choutuppal, Food"
                    value={submitTag}
                    onChange={(e) => setSubmitTag(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp (Optional)
                  </label>
                  <input
                    type="tel"
                    disabled={submitting}
                    placeholder="e.g. 9876543210"
                    value={submitPhone}
                    onChange={(e) => setSubmitPhone(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black py-3 rounded-xl text-xs transition shadow-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Submitting for Review...</span>
                    </>
                  ) : (
                    <span>Submit for Moderation Approval</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  )
}
