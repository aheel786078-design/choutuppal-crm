'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { Clapperboard, Plus, Trash2, X, AlertCircle, Loader2, Instagram, RefreshCw } from 'lucide-react'
import { AdminHeader } from '@/components/admin/admin-header'
import { ShortItem } from '@/lib/types'
import { PRESET_PHOTO_COVERS } from '@/lib/constants'

export default function ShortsAdminPage() {
  const [shorts, setShorts] = useState<ShortItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [igInfo, setIgInfo] = useState<{ username: string; connected: boolean; lastSyncedAt: string | null }>({
    username: 'choutuppalapp',
    connected: false,
    lastSyncedAt: null,
  })
  const [syncingIg, setSyncingIg] = useState(false)
  const [syncNotice, setSyncNotice] = useState<{ ok: boolean; text: string } | null>(null)
  const [formData, setFormData] = useState({
    title: '',
    videoUrl: '',
    thumbnailUrl: PRESET_PHOTO_COVERS[0].url,
    tags: 'Choutuppal, Reels',
  })

  const fetchShorts = async () => {
    try {
      setLoading(true)
      setError(null)
      const [contentRes, shortsRes] = await Promise.all([
        fetch('/api/admin/content'),
        fetch('/api/shorts').catch(() => null),
      ])
      const data = await contentRes.json()
      if (data.success) {
        setShorts(data.shorts || [])
      } else {
        setError(data.error || 'Failed to load video shorts')
      }
      if (shortsRes && shortsRes.ok) {
        const sData = await shortsRes.json().catch(() => null)
        if (sData?.instagram) {
          setIgInfo({
            username: sData.instagram.username || 'choutuppalapp',
            connected: Boolean(sData.instagram.connected),
            lastSyncedAt: sData.instagram.lastSyncedAt || null,
          })
        }
      }
    } catch (err: any) {
      setError(err.message || 'Network error fetching video shorts')
    } finally {
      setLoading(false)
    }
  }

  const handleSyncInstagram = async () => {
    try {
      setSyncingIg(true)
      setSyncNotice(null)
      const res = await fetch('/api/admin/instagram-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      const data = await res.json()
      if (data.success) {
        setSyncNotice({
          ok: true,
          text: data.message || `Synced ${data.syncedCount ?? 0} Reels from @${data.username || igInfo.username}`,
        })
        await fetchShorts()
      } else {
        setSyncNotice({ ok: false, text: data.error || 'Instagram sync failed' })
      }
    } catch (err: any) {
      setSyncNotice({ ok: false, text: err.message || 'Network error syncing Instagram Reels' })
    } finally {
      setSyncingIg(false)
    }
  }

  useEffect(() => {
    fetchShorts()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) return

    let finalVideoUrl = formData.videoUrl.trim() || 'https://www.youtube.com'
    if (finalVideoUrl.startsWith('/')) {
      finalVideoUrl = `https://choutuppal.in${finalVideoUrl}`
    }

    let finalThumbnailUrl = (formData.thumbnailUrl || PRESET_PHOTO_COVERS[0].url).trim()
    if (finalThumbnailUrl.startsWith('/')) {
      finalThumbnailUrl = `https://choutuppal.in${finalThumbnailUrl}`
    }

    try {
      setSaving(true)
      setError(null)
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'short',
          action: 'create',
          item: {
            title: formData.title.trim(),
            videoUrl: finalVideoUrl,
            thumbnailUrl: finalThumbnailUrl,
            tags: formData.tags.split(',').map((t) => t.trim()).filter(Boolean),
            isActive: true,
          },
        }),
      })
      const data = await res.json()
      if (data.success) {
        setIsModalOpen(false)
        setFormData({
          title: '',
          videoUrl: '',
          thumbnailUrl: PRESET_PHOTO_COVERS[0].url,
          tags: 'Choutuppal, Reels',
        })
        fetchShorts()
      } else {
        setError(data.error || 'Failed to save video short')
      }
    } catch (err: any) {
      setError(err.message || 'Network error saving video short')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this short?')) return

    try {
      setError(null)
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'short',
          action: 'delete',
          id,
        }),
      })
      const data = await res.json()
      if (data.success) {
        fetchShorts()
      } else {
        setError(data.error || 'Failed to delete video short')
      }
    } catch (err: any) {
      setError(err.message || 'Network error deleting video short')
    }
  }

  const handleToggle = async (id: string) => {
    try {
      setError(null)
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'short',
          action: 'toggle',
          id,
        }),
      })
      const data = await res.json()
      if (data.success) {
        fetchShorts()
      } else {
        setError(data.error || 'Failed to toggle status')
      }
    } catch (err: any) {
      setError(err.message || 'Network error toggling status')
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <AdminHeader
        title="Video Shorts & Reels Manager"
        subtitle="Manage vertical video shorts and community videos"
        onAddClick={() => setIsModalOpen(true)}
        addLabel="Add Video Short"
      />

      <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* Instagram Reels Auto-Sync Banner */}
        <div className="bg-gradient-to-r from-pink-50 via-white to-amber-50 border border-pink-200/80 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Instagram className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-sm text-slate-900">
                  Instagram Reels Auto-Sync (@{igInfo.username})
                </h3>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    igInfo.connected
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {igInfo.connected ? 'Connected' : 'Token Pending'}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                {igInfo.lastSyncedAt
                  ? `Last synced: ${new Date(igInfo.lastSyncedAt).toLocaleString('en-IN')}`
                  : 'Connect your Meta Instagram Access Token in Settings to automatically import Reels onto /shorts.'}
              </p>
              {syncNotice && (
                <p
                  className={`text-xs font-semibold mt-1.5 ${
                    syncNotice.ok ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {syncNotice.text}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncInstagram}
              disabled={syncingIg}
              className="px-3.5 py-2 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingIg ? 'animate-spin' : ''}`} />
              <span>{syncingIg ? 'Syncing...' : 'Sync Reels Now'}</span>
            </button>
            <Link
              href="/admin/settings#instagram"
              className="px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-colors"
            >
              Configure Token
            </Link>
          </div>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-3 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button onClick={() => setError(null)} className="text-slate-400 hover:text-slate-700">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center p-12 text-slate-500 gap-2">
            <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />
            <span className="text-sm">Loading video shorts...</span>
          </div>
        ) : shorts.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 p-8 text-center text-slate-500">
            <Clapperboard className="w-10 h-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No video shorts found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {shorts.map((item) => (
              <div key={item.id} className="bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 overflow-hidden shadow">
                <div className="relative h-48 bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.thumbnailUrl} alt={item.title} className="w-full h-full object-cover" />
                  <span className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded font-mono">
                    👁️ {item.views || 0}
                  </span>
                  <button
                    onClick={() => handleToggle(item.id)}
                    className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-bold ${
                      item.isActive ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
                    }`}
                  >
                    {item.isActive ? 'Active' : 'Hidden'}
                  </button>
                </div>
                <div className="p-3 space-y-2">
                  <h4 className="font-semibold text-xs text-slate-900 line-clamp-2">{item.title}</h4>
                  <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                    <span className="text-[10px] text-emerald-700 font-medium">
                      {Array.isArray(item.tags) ? item.tags.join(', ') : 'Reels'}
                    </span>
                    <button onClick={() => handleDelete(item.id)} className="text-rose-600 hover:text-rose-700 p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">Add Video Short</h3>
              <button onClick={() => setIsModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400 hover:text-slate-900" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Video URL (Instagram Reel / YouTube / MP4)</label>
                <input
                  type="text"
                  required
                  value={formData.videoUrl}
                  onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                  placeholder="https://www.instagram.com/reel/... or https://..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Thumbnail Image URL</label>
                <input
                  type="text"
                  value={formData.thumbnailUrl}
                  onChange={(e) => setFormData({ ...formData, thumbnailUrl: e.target.value })}
                  placeholder="https://... or /assets/..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm"
                >
                  {saving ? 'Saving...' : 'Save Short'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
