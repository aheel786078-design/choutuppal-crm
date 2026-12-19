'use client'

import React, { useState, useEffect } from 'react'
import { Image as ImageIcon, Plus, Eye, Trash2, X, ExternalLink, Loader2, CheckCircle2, AlertCircle, ToggleLeft, ToggleRight, Upload } from 'lucide-react'
import { AdminHeader } from '@/components/admin/admin-header'
import { BannerItem } from '@/lib/types'
import { PRESET_PHOTO_COVERS } from '@/lib/constants'
import { MediaPickerModal } from '@/components/common/media-picker-modal'

function formatBannerType(type: string) {
  return (type || '')
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

export default function BannersAdminPage() {
  const [banners, setBanners] = useState<BannerItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionMsg, setActionMsg] = useState<string | null>(null)

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    imageUrl: PRESET_PHOTO_COVERS[5].url,
    linkUrl: '',
    type: 'TOP_BANNER' as const,
  })

  const fetchBanners = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch('/api/admin/content')
      const data = await res.json()
      if (data.success) {
        setBanners(data.banners || [])
      } else {
        setError(data.error || 'Failed to load banners')
      }
    } catch (err: any) {
      setError(err.message || 'Network error fetching banners')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBanners()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) return

    let finalImageUrl = formData.imageUrl.replace(/\s+/g, '').trim()
    if (finalImageUrl.startsWith('/')) {
      finalImageUrl = `https://choutuppal.in${finalImageUrl}`
    } else if (!finalImageUrl.startsWith('http://') && !finalImageUrl.startsWith('https://')) {
      finalImageUrl = `https://${finalImageUrl}`
    }

    try {
      setSaving(true)
      setError(null)
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'banner',
          action: 'create',
          item: {
            title: formData.title.trim(),
            imageUrl: finalImageUrl,
            linkUrl: formData.linkUrl.trim(),
            type: formData.type,
            isActive: true,
            clicks: 0,
            impressions: 0,
            startDate: new Date().toISOString(),
          },
        }),
      })
      const data = await res.json()
      if (data.success) {
        setActionMsg('Banner created and saved successfully!')
        setTimeout(() => setActionMsg(null), 3000)
        setIsModalOpen(false)
        setFormData({
          title: '',
          imageUrl: PRESET_PHOTO_COVERS[5].url,
          linkUrl: '',
          type: 'TOP_BANNER',
        })
        fetchBanners()
      } else {
        setError(data.error || 'Failed to save banner')
      }
    } catch (err: any) {
      setError(err.message || 'Network error saving banner')
    } finally {
      setSaving(false)
    }
  }

  const handleToggle = async (id: string) => {
    try {
      setError(null)
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'banner', id, action: 'toggle' }),
      })
      const data = await res.json()
      if (data.success) {
        setBanners((prev) =>
          prev.map((b) => (b.id === id ? { ...b, isActive: !b.isActive } : b))
        )
      } else {
        setError(data.error || 'Failed to toggle status')
      }
    } catch (err: any) {
      setError(err.message || 'Network error toggling status')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this promotional banner?')) return
    try {
      setError(null)
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'banner', id, action: 'delete' }),
      })
      const data = await res.json()
      if (data.success) {
        setBanners((prev) => prev.filter((b) => b.id !== id))
        setActionMsg('Banner deleted successfully.')
        setTimeout(() => setActionMsg(null), 3000)
      } else {
        setError(data.error || 'Failed to delete banner')
      }
    } catch (err: any) {
      setError(err.message || 'Network error deleting banner')
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <AdminHeader
        title="Banners & Featured Stories"
        subtitle="Manage promotional banners, hero sliders and featured story promotions"
        onAddClick={() => setIsModalOpen(true)}
        addLabel="Add Banner"
      />

      <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto w-full">
        {actionMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{actionMsg}</span>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-2.5 rounded-xl text-xs flex items-center justify-between font-medium">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <span>{error}</span>
            </div>
            <button onClick={fetchBanners} className="underline hover:text-red-950 text-[11px]">Retry</button>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center p-16 text-slate-500 space-y-2">
            <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
            <span className="text-xs">Loading persisted banners...</span>
          </div>
        ) : banners.length === 0 ? (
          <div className="text-center p-16 bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 space-y-3">
            <ImageIcon className="w-10 h-10 text-slate-400 mx-auto" />
            <h4 className="text-sm font-semibold text-slate-700">No Banners Found</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Promotional banners display on the homepage carousel and category headers.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg"
            >
              Create First Banner
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {banners.map((item) => (
              <div key={item.id} className="bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 overflow-hidden">
                <div className="relative h-44 bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                  <span className="absolute top-2 left-2 bg-emerald-600 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow-sm">
                    {formatBannerType(item.type)}
                  </span>
                  <button
                    onClick={() => handleToggle(item.id)}
                    className={`absolute top-2 right-2 px-2 py-0.5 rounded text-[10px] font-bold shadow-sm flex items-center gap-1 ${
                      item.isActive ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}
                  >
                    {item.isActive ? 'Active' : 'Inactive'}
                  </button>
                </div>
                <div className="p-3 space-y-2">
                  <h4 className="font-semibold text-xs text-slate-900 truncate">{item.title}</h4>
                  {item.linkUrl && (
                    <p className="text-[11px] text-emerald-600 truncate flex items-center gap-1">
                      <ExternalLink className="w-3 h-3" />
                      <span>{item.linkUrl}</span>
                    </p>
                  )}
                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-100">
                    <span>Clicks: {item.clicks || 0} • Impr: {item.impressions || 0}</span>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="text-rose-600 hover:text-rose-700 p-1"
                      title="Delete banner"
                    >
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
              <h3 className="text-sm font-bold text-slate-900">Create Banner Ad</h3>
              <button onClick={() => setIsModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400 hover:text-slate-900" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Banner Title *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Promotional banner headline"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Banner Image *</label>
                <div className="flex items-center gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => setIsMediaPickerOpen(true)}
                    className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>ఫోటో ఎంచుకోండి లేదా అప్‌లోడ్ చేయండి (Choose / Upload)</span>
                  </button>
                  <span className="text-[11px] text-slate-400">లేదా డైరెక్ట్ URL ఇవ్వండి</span>
                </div>
                <input
                  type="text"
                  required
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  placeholder="https://... or /assets/choutuppal-app-banner.jpg"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 font-mono"
                />
                {formData.imageUrl && (
                  <div className="mt-2 h-28 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={formData.imageUrl}
                      alt="Banner Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Banner Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                >
                  <option value="TOP_BANNER">Top Carousel Banner</option>
                  <option value="POPUP">Popup Welcome Ad</option>
                  <option value="STORY">Featured Story Card</option>
                  <option value="IN_FEED">In-Feed Native Ad</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Destination URL</label>
                <input
                  type="text"
                  value={formData.linkUrl}
                  onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                  placeholder="/business/... or https://..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-bold flex items-center gap-1.5"
                >
                  {saving && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{saving ? 'Saving...' : 'Save Banner'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={isMediaPickerOpen}
        onClose={() => setIsMediaPickerOpen(false)}
        onSelect={(url) => {
          const clean = url.replace(/\s+/g, '').trim()
          setFormData({ ...formData, imageUrl: clean.startsWith('/') ? `https://choutuppal.in${clean}` : clean })
        }}
        currentValue={formData.imageUrl}
        title="బ్యానర్ ఫోటో ఎంచుకోండి (Select Banner Photo)"
        source="banner"
      />
    </div>
  )
}

