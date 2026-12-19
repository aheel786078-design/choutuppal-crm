'use client'

import React, { useState, useEffect } from 'react'
import {
  Flame,
  Plus,
  Clock,
  CheckCircle2,
  Trash2,
  Calendar,
  Image as ImageIcon,
  Tag,
  Store,
  Phone,
  ExternalLink,
  Send,
  X,
  Heart,
  MessageSquare,
  Share2,
  Eye,
  Lock,
  Upload,
} from 'lucide-react'
import { AdminHeader } from '@/components/admin/admin-header'
import { MediaPickerModal } from '@/components/common/media-picker-modal'
import { UserStory, UserOffer } from '@/lib/types'
import { PRESET_PHOTO_COVERS } from '@/lib/constants'
import { Loader2, AlertCircle } from 'lucide-react'

export default function StoriesOffersPage() {
  const [activeTab, setActiveTab] = useState<'stories' | 'offers'>('stories')
  const [stories, setStories] = useState<UserStory[]>([])
  const [offers, setOffers] = useState<UserOffer[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionMsg, setActionMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false)
  const [mediaTarget, setMediaTarget] = useState<'story' | 'offer'>('offer')

  const [isStoryModalOpen, setIsStoryModalOpen] = useState(false)
  const [storyForm, setStoryForm] = useState({
    businessName: '',
    ownerPhone: '9848012345',
    caption: '',
    mediaUrl: PRESET_PHOTO_COVERS[0].url,
  })

  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false)
  const [offerForm, setOfferForm] = useState({
    businessName: '',
    ownerPhone: '9848012345',
    title: '',
    discount: '20% Off',
    terms: '',
    imageUrl: PRESET_PHOTO_COVERS[4].url,
    endDateDays: 7,
  })

  const fetchContent = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await fetch('/api/admin/content')
      const data = await res.json()
      if (data.success) {
        setStories(data.stories || [])
        setOffers(data.offers || [])
      } else {
        setError(data.error || 'Failed to load content')
      }
    } catch (err: any) {
      setError(err.message || 'Network error fetching content')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchContent()
  }, [])

  const handleAddStory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!storyForm.caption.trim()) return

    try {
      setSaving(true)
      setError(null)
      const newStoryPayload = {
        businessId: 'lst_user',
        businessName: storyForm.businessName.trim() || 'Choutuppal Merchant',
        ownerPhone: storyForm.ownerPhone.trim(),
        mediaUrl: storyForm.mediaUrl.replace(/\s+/g, '').trim(),
        caption: storyForm.caption.trim(),
        status: 'published',
        expiresAt: new Date(Date.now() + 86400000 * 2).toISOString(),
      }

      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'story', action: 'create', item: newStoryPayload }),
      })
      const data = await res.json()
      if (data.success) {
        setActionMsg('Story published live for 24-48 hours!')
        setTimeout(() => setActionMsg(null), 3000)
        setIsStoryModalOpen(false)
        setStoryForm({
          businessName: '',
          ownerPhone: '9848012345',
          caption: '',
          mediaUrl: PRESET_PHOTO_COVERS[0].url,
        })
        fetchContent()
      } else {
        setError(data.error || 'Failed to publish story')
      }
    } catch (err: any) {
      setError(err.message || 'Network error publishing story')
    } finally {
      setSaving(false)
    }
  }

  const handleAddOffer = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!offerForm.title.trim()) return

    try {
      setSaving(true)
      setError(null)
      const newOfferPayload = {
        businessId: 'lst_user',
        businessName: offerForm.businessName.trim() || 'Local Merchant',
        ownerPhone: offerForm.ownerPhone.trim(),
        title: offerForm.title.trim(),
        discount: offerForm.discount.trim(),
        terms: offerForm.terms.trim() || 'Terms & Conditions apply.',
        imageUrl: offerForm.imageUrl.replace(/\s+/g, '').trim(),
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 86400000 * (offerForm.endDateDays || 7)).toISOString(),
        status: 'published',
      }

      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'offer', action: 'create', item: newOfferPayload }),
      })
      const data = await res.json()
      if (data.success) {
        setActionMsg('Promotional offer created successfully!')
        setTimeout(() => setActionMsg(null), 3000)
        setIsOfferModalOpen(false)
        setOfferForm({
          businessName: '',
          ownerPhone: '9848012345',
          title: '',
          discount: '20% Off',
          terms: '',
          imageUrl: PRESET_PHOTO_COVERS[4].url,
          endDateDays: 7,
        })
        fetchContent()
      } else {
        setError(data.error || 'Failed to create offer')
      }
    } catch (err: any) {
      setError(err.message || 'Network error creating offer')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteStory = async (id: string) => {
    if (!confirm('Are you sure you want to delete this story?')) return
    try {
      setError(null)
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'story', id, action: 'delete' }),
      })
      const data = await res.json()
      if (data.success) {
        setStories((prev) => prev.filter((s) => s.id !== id))
        setActionMsg('Story deleted successfully.')
        setTimeout(() => setActionMsg(null), 3000)
      } else {
        setError(data.error || 'Failed to delete story')
      }
    } catch (err: any) {
      setError(err.message || 'Network error deleting story')
    }
  }

  const handleDeleteOffer = async (id: string) => {
    if (!confirm('Are you sure you want to delete this promotional offer?')) return
    try {
      setError(null)
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'offer', id, action: 'delete' }),
      })
      const data = await res.json()
      if (data.success) {
        setOffers((prev) => prev.filter((o) => o.id !== id))
        setActionMsg('Promotional offer deleted successfully.')
        setTimeout(() => setActionMsg(null), 3000)
      } else {
        setError(data.error || 'Failed to delete offer')
      }
    } catch (err: any) {
      setError(err.message || 'Network error deleting offer')
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <AdminHeader
        title="Stories & Promotional Offers Hub"
        subtitle="Manage user-submitted stories with media and promotional offers with automatic expiry"
        onAddClick={() => (activeTab === 'stories' ? setIsStoryModalOpen(true) : setIsOfferModalOpen(true))}
        addLabel={activeTab === 'stories' ? 'Add Story' : 'Add Offer'}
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
            <button onClick={fetchContent} className="underline hover:text-red-950 text-[11px]">Retry</button>
          </div>
        )}

        {/* Toggle Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveTab('stories')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activeTab === 'stories' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
              }`}
            >
              <Flame className="w-4 h-4" />
              <span>Active Stories ({stories.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('offers')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activeTab === 'offers' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900 bg-white border border-slate-200'
              }`}
            >
              <Tag className="w-4 h-4" />
              <span>Promotional Offers ({offers.length})</span>
            </button>
          </div>

          <span className="text-xs text-slate-600">
            Auto-expiring queue active (24h–7d)
          </span>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center p-16 text-slate-500 space-y-2">
            <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
            <span className="text-xs">Loading {activeTab}...</span>
          </div>
        ) : activeTab === 'stories' ? (
          /* STORIES GRID */
          stories.length === 0 ? (
            <div className="p-16 text-center bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-600 text-xs space-y-2">
              <p>No active stories found.</p>
              <button
                onClick={() => setIsStoryModalOpen(true)}
                className="px-3 py-1.5 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded-lg text-xs"
              >
                Post Story
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              {stories.map((st) => (
                <div key={st.id} className="bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 overflow-hidden shadow">
                  <div className="relative h-64 bg-slate-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={st.mediaUrl} alt="Story" className="w-full h-full object-cover" />
                    <span className="absolute top-2 left-2 bg-gradient-to-r from-pink-500 to-rose-500 text-white text-[10px] font-bold px-2 py-0.5 rounded shadow">
                      {st.status.toUpperCase()}
                    </span>
                    <div className="absolute bottom-2 left-2 right-2 bg-white/95 backdrop-blur-sm shadow-sm border border-slate-200/60 p-2 rounded-lg text-slate-800 text-xs">
                      <p className="line-clamp-2">{st.caption}</p>
                    </div>
                  </div>

                  <div className="p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h5 className="font-bold text-xs text-slate-900 truncate max-w-[65%]">{st.businessName}</h5>
                      <span className="text-[10px] text-emerald-600 font-mono font-medium">{st.ownerPhone}</span>
                    </div>

                    {/* Private Analytics Bar */}
                    <div className="grid grid-cols-4 gap-1 py-1.5 px-2 bg-slate-50 rounded-lg text-slate-600 text-[10px] font-medium border border-slate-100">
                      <span className="flex items-center gap-1 justify-center" title="Views">
                        <Eye className="w-3 h-3 text-slate-400" />
                        <span>{st.viewsCount ?? 0}</span>
                      </span>
                      <span className="flex items-center gap-1 justify-center" title="Likes (Private)">
                        <Heart className="w-3 h-3 text-rose-500 fill-rose-500/20" />
                        <span>{st.likesCount ?? 0}</span>
                      </span>
                      <span className="flex items-center gap-1 justify-center" title="Questions/Comments (Private)">
                        <MessageSquare className="w-3 h-3 text-blue-500" />
                        <span>{st.commentsCount ?? (st.comments?.length || 0)}</span>
                      </span>
                      <span className="flex items-center gap-1 justify-center" title="Shares (Private)">
                        <Share2 className="w-3 h-3 text-emerald-500" />
                        <span>{st.sharesCount ?? 0}</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1 border-t border-slate-100">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-500" />
                        {st.expiresAt ? `Expires ${new Date(st.expiresAt).toLocaleDateString()}` : 'Live'}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-0.5 text-[9px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded font-mono">
                          <Lock className="w-2.5 h-2.5" />
                          Private Stats
                        </span>
                        <button
                          onClick={() => handleDeleteStory(st.id)}
                          className="text-rose-600 hover:text-rose-800 p-1"
                          title="Delete story"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          /* OFFERS GRID */
          offers.length === 0 ? (
            <div className="p-16 text-center bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-600 text-xs space-y-2">
              <p>No active promotional offers found.</p>
              <button
                onClick={() => setIsOfferModalOpen(true)}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs"
              >
                Create Offer
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {offers.map((off) => (
                <div key={off.id} className="bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 p-4 flex gap-4">
                  {off.imageUrl && (
                    <div className="w-28 h-28 rounded-xl bg-slate-100 overflow-hidden shrink-0 border border-slate-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={off.imageUrl} alt={off.title} className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0 space-y-1.5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold px-2 py-0.5 rounded">
                          {off.discount}
                        </span>
                        <h4 className="font-bold text-xs text-slate-900 truncate">{off.title}</h4>
                      </div>
                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-1">{off.terms}</p>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-600 pt-2 border-t border-slate-100">
                      <span className="truncate">{off.businessName}</span>
                      <button
                        onClick={() => handleDeleteOffer(off.id)}
                        className="text-rose-600 hover:text-rose-800 p-1"
                        title="Delete offer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* CREATE STORY MODAL */}
      {isStoryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-sm text-slate-900">Post Business Story</h3>
              <button onClick={() => setIsStoryModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleAddStory} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name</label>
                <input
                  type="text"
                  required
                  value={storyForm.businessName}
                  onChange={(e) => setStoryForm({ ...storyForm, businessName: e.target.value })}
                  placeholder="e.g. Sri Sai Ram Automobiles"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Contact Phone</label>
                <input
                  type="tel"
                  required
                  value={storyForm.ownerPhone}
                  onChange={(e) => setStoryForm({ ...storyForm, ownerPhone: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">Story Media URL (Photo) *</label>
                  <button
                    type="button"
                    onClick={() => {
                      setMediaTarget('story')
                      setIsMediaPickerOpen(true)
                    }}
                    className="px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Choose / Upload</span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={storyForm.mediaUrl}
                  onChange={(e) => setStoryForm({ ...storyForm, mediaUrl: e.target.value })}
                  placeholder="https://... or /assets/..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Story Caption / Announcement *</label>
                <textarea
                  rows={2}
                  required
                  value={storyForm.caption}
                  onChange={(e) => setStoryForm({ ...storyForm, caption: e.target.value })}
                  placeholder="Special weekend offer..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setIsStoryModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 rounded-lg text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 bg-pink-600 hover:bg-pink-500 text-white rounded text-xs font-bold flex items-center gap-1.5"
                >
                  {saving && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{saving ? 'Publishing...' : 'Publish Story (48h)'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE OFFER MODAL */}
      {isOfferModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm text-slate-900 max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-sm text-slate-900">Create Promotional Offer</h3>
              <button onClick={() => setIsOfferModalOpen(false)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <form onSubmit={handleAddOffer} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Offer Title *</label>
                <input
                  type="text"
                  required
                  value={offerForm.title}
                  onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                  placeholder="e.g. Festival Season Mega Discount"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Discount Tag *</label>
                  <input
                    type="text"
                    required
                    value={offerForm.discount}
                    onChange={(e) => setOfferForm({ ...offerForm, discount: e.target.value })}
                    placeholder="e.g. ₹500 Off / 25% Off"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Validity (Days)</label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={offerForm.endDateDays}
                    onChange={(e) => setOfferForm({ ...offerForm, endDateDays: parseInt(e.target.value) || 7 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name</label>
                <input
                  type="text"
                  required
                  value={offerForm.businessName}
                  onChange={(e) => setOfferForm({ ...offerForm, businessName: e.target.value })}
                  placeholder="e.g. Yadadri Mega Township"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-semibold text-slate-700">Banner/Photo URL</label>
                  <button
                    type="button"
                    onClick={() => {
                      setMediaTarget('offer')
                      setIsMediaPickerOpen(true)
                    }}
                    className="px-2 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Choose / Upload</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={offerForm.imageUrl}
                  onChange={(e) => setOfferForm({ ...offerForm, imageUrl: e.target.value })}
                  placeholder="https://... or /assets/..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Offer Terms / Description</label>
                <textarea
                  rows={2}
                  value={offerForm.terms}
                  onChange={(e) => setOfferForm({ ...offerForm, terms: e.target.value })}
                  placeholder="Valid till Sunday. Min purchase ₹1,000..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setIsOfferModalOpen(false)}
                  className="px-3 py-1.5 bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 rounded-lg text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold flex items-center gap-1.5"
                >
                  {saving && <Loader2 className="w-3 h-3 animate-spin" />}
                  <span>{saving ? 'Creating...' : 'Create Offer'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Media Picker & Direct R2 Upload Modal */}
      <MediaPickerModal
        isOpen={isMediaPickerOpen}
        onClose={() => setIsMediaPickerOpen(false)}
        onSelect={(url) => {
          const fullUrl = url.startsWith('/') ? `https://choutuppal.in${url}` : url
          if (mediaTarget === 'story') {
            setStoryForm({ ...storyForm, mediaUrl: fullUrl })
          } else {
            setOfferForm({ ...offerForm, imageUrl: fullUrl })
          }
        }}
        currentValue={mediaTarget === 'story' ? storyForm.mediaUrl : offerForm.imageUrl}
        title={mediaTarget === 'story' ? 'స్టోరీ ఫోటో ఎంచుకోండి (Story Photo)' : 'ఆఫర్ బ్యానర్ ఫోటో ఎంచుకోండి (Offer Photo)'}
        source="manual"
      />
    </div>
  )
}

