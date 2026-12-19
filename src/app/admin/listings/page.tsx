'use client'

import React, { useState, useEffect } from 'react'
import {
  Store,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  Edit,
  Trash2,
  Phone,
  MessageCircle,
  MapPin,
  ExternalLink,
  Sparkles,
  Smartphone,
  Eye,
  RefreshCw,
  Image as ImageIcon,
  Tag,
  Send,
  X,
  LayoutGrid,
  Table as TableIcon,
  Maximize2,
  Upload,
  CheckSquare,
  Square,
  Archive,
  AlertTriangle,
  Layers,
} from 'lucide-react'
import { AdminHeader } from '@/components/admin/admin-header'
import { ListingDualPreview } from '@/components/admin/listing-preview-card'
import { MediaPickerModal } from '@/components/common/media-picker-modal'
import { Listing, Category, Village } from '@/lib/types'
import { STANDARD_CATEGORIES, STANDARD_VILLAGES, PRESET_PHOTO_COVERS } from '@/lib/constants'

export default function ListingsPage() {
  const [listings, setListings] = useState<Listing[]>([])
  const [categories, setCategories] = useState<Category[]>(STANDARD_CATEGORIES)
  const [villages, setVillages] = useState<Village[]>(STANDARD_VILLAGES)
  const [loading, setLoading] = useState(true)
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false)

  // View Mode: 'table' with dedicated photo column or 'grid'
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table')

  // Search & Filter
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')

  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 20

  // Photo Zoom Lightbox Modal
  const [zoomedPhoto, setZoomedPhoto] = useState<{ url: string; title: string } | null>(null)

  // Create / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  // Test WhatsApp Send State
  const [testSendPhone, setTestSendPhone] = useState('')
  const [testSendListing, setTestSendListing] = useState<Listing | null>(null)
  const [isSendingWhatsApp, setIsSendingWhatsApp] = useState(false)
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'success' | 'error' } | null>(null)

  // Bulk Selection & Operations State
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkModalAction, setBulkModalAction] = useState<'publish' | 'archive' | 'set_category' | 'set_featured' | null>(null)
  const [bulkCategoryTarget, setBulkCategoryTarget] = useState(STANDARD_CATEGORIES[0]?.id || 'cat-automobile')
  const [bulkFeaturedTarget, setBulkFeaturedTarget] = useState(true)
  const [isBulkProcessing, setIsBulkProcessing] = useState(false)

  // Form Data
  const [formData, setFormData] = useState({
    title: '',
    type: 'BUSINESS',
    categoryId: 'cat-automobile',
    villageId: 'v-choutuppal',
    coverImage: PRESET_PHOTO_COVERS[0].url,
    gallery: [PRESET_PHOTO_COVERS[0].url],
    phone: '9848012345',
    whatsapp: '9848012345',
    email: '',
    address: 'Near Main Bus Stand, Choutuppal',
    price: 'Available',
    description: '',
    status: 'APPROVED',
    isFeatured: true,
    isPremium: false,
    displayOrder: 100,
  })

  const fetchListings = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/listings')
      const data = await res.json()
      if (data.success) {
        setListings(data.listings || [])
      }
    } catch (err) {
      console.warn('Fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchListings()
  }, [])

  const handleOpenCreate = () => {
    setEditingId(null)
    setFormData({
      title: '',
      type: 'BUSINESS',
      categoryId: 'cat-automobile',
      villageId: 'v-choutuppal',
      coverImage: PRESET_PHOTO_COVERS[0].url,
      gallery: [PRESET_PHOTO_COVERS[0].url],
      phone: '9848012345',
      whatsapp: '9848012345',
      email: '',
      address: 'Main Road, Choutuppal',
      price: 'Available',
      description: '',
      status: 'APPROVED',
      isFeatured: true,
      isPremium: false,
      displayOrder: 100,
    })
    setIsModalOpen(true)
  }

  const handleOpenEdit = (item: Listing) => {
    setEditingId(item.id)
    setFormData({
      title: item.title,
      type: item.type,
      categoryId: item.categoryId,
      villageId: item.villageId,
      coverImage: item.coverImage,
      gallery: item.gallery || [item.coverImage],
      phone: item.phone,
      whatsapp: item.whatsapp || item.phone,
      email: item.email || '',
      address: item.address,
      price: item.price || 'Available',
      description: item.description,
      status: item.status,
      isFeatured: item.isFeatured,
      isPremium: item.isPremium,
      displayOrder: item.displayOrder !== undefined ? item.displayOrder : 100,
    })
    setIsModalOpen(true)
  }

  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.title.trim()) {
      alert('Please enter listing title')
      return
    }

    setIsSaving(true)
    try {
      let coverImage = (formData.coverImage || '').replace(/\s+/g, '').trim()
      if (coverImage.startsWith('/')) {
        coverImage = `https://choutuppal.in${coverImage}`
      } else if (coverImage && !coverImage.startsWith('http://') && !coverImage.startsWith('https://')) {
        coverImage = `https://${coverImage}`
      }
      const cleanFormData = { ...formData, coverImage }
      const method = editingId ? 'PUT' : 'POST'
      const payload = editingId ? { id: editingId, ...cleanFormData } : cleanFormData

      const res = await fetch('/api/admin/listings', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await res.json()
      if (data.success) {
        setIsModalOpen(false)
        fetchListings()
        setFeedbackMsg({
          text: editingId ? 'Listing & Photo updated in Website & CRM Flow!' : 'Listing created with Photo & synced to Website and WhatsApp CRM!',
          type: 'success',
        })
        setTimeout(() => setFeedbackMsg(null), 5000)
      } else {
        alert(data.error || 'Failed to save listing')
      }
    } catch (err: any) {
      alert(err.message)
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteListing = async (id: string) => {
    if (!confirm('Are you sure you want to delete this listing from Website and CRM?')) return

    try {
      const res = await fetch(`/api/admin/listings?id=${id}`, { method: 'DELETE' })
      const data = await res.json()
      if (data.success) {
        fetchListings()
        setFeedbackMsg({ text: 'Listing removed successfully', type: 'success' })
        setTimeout(() => setFeedbackMsg(null), 3000)
      }
    } catch (err: any) {
      alert(err.message)
    }
  }

  const handleQuickChangePhoto = async (item: Listing, newUrl: string) => {
    try {
      const cleanUrl = newUrl.replace(/\s+/g, '').trim()
      const res = await fetch('/api/admin/listings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item.id,
          coverImage: cleanUrl,
          gallery: [cleanUrl, ...(item.gallery?.filter((g) => g !== cleanUrl) || [])],
        }),
      })
      const data = await res.json()
      if (data.success) {
        setListings((prev) =>
          prev.map((l) =>
            l.id === item.id ? { ...l, coverImage: newUrl, gallery: [newUrl] } : l,
          ),
        )
        setFeedbackMsg({
          text: `Photo updated for ${item.title.slice(0, 20)}... and synced to WhatsApp Flow!`,
          type: 'success',
        })
        setTimeout(() => setFeedbackMsg(null), 4000)
      }
    } catch (err: any) {
      console.warn(err)
    }
  }

  const handleTriggerTestWhatsApp = (listing: Listing) => {
    setTestSendListing(listing)
    setTestSendPhone(listing.whatsapp || listing.phone || '9848012345')
  }

  const handleExecuteWhatsAppSend = async () => {
    if (!testSendListing || !testSendPhone) return
    setIsSendingWhatsApp(true)
    try {
      const res = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: testSendPhone,
          listingId: testSendListing.id,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setTestSendListing(null)
        const isDelivered = data.providerDelivered === true
        setFeedbackMsg({
          text: isDelivered
            ? `Listing Photo Card successfully dispatched to WhatsApp (${testSendPhone})!`
            : `[Sandbox Mode] WhatsApp photo card simulated successfully for ${testSendPhone} (Meta Cloud API credentials unconfigured).`,
          type: 'success',
        })
        setTimeout(() => setFeedbackMsg(null), 5000)
      } else {
        setFeedbackMsg({
          text: data.error || 'WhatsApp send failed',
          type: 'error',
        })
        setTimeout(() => setFeedbackMsg(null), 5000)
      }
    } catch (err: any) {
      setFeedbackMsg({
        text: err.message || 'WhatsApp send error',
        type: 'error',
      })
      setTimeout(() => setFeedbackMsg(null), 5000)
    } finally {
      setIsSendingWhatsApp(false)
    }
  }

  // Bulk Selection Handlers
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]))
  }

  const toggleSelectAllOnPage = () => {
    const pageIds = paginatedListings.map((l) => l.id)
    const allSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id))
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !pageIds.includes(id)))
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])))
    }
  }

  const clearSelection = () => {
    setSelectedIds([])
  }

  const handleOpenBulkModal = (action: 'publish' | 'archive' | 'set_category' | 'set_featured') => {
    setBulkModalAction(action)
  }

  const handleExecuteBulk = async () => {
    if (!bulkModalAction || selectedIds.length === 0) return
    try {
      setIsBulkProcessing(true)
      const res = await fetch('/api/admin/listings/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: bulkModalAction,
          listingIds: selectedIds,
          categoryId: bulkModalAction === 'set_category' ? bulkCategoryTarget : undefined,
          isFeatured: bulkModalAction === 'set_featured' ? bulkFeaturedTarget : undefined,
          idempotencyKey: `bulk_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setFeedbackMsg({
          text: data.message || `Bulk ${bulkModalAction} completed: ${data.succeededCount} updated, ${data.skippedCount} skipped.`,
          type: 'success',
        })
        setSelectedIds([])
        setBulkModalAction(null)
        fetchListings()
        setTimeout(() => setFeedbackMsg(null), 6000)
      } else {
        setFeedbackMsg({
          text: data.error || `Bulk ${bulkModalAction} operation failed.`,
          type: 'error',
        })
        setTimeout(() => setFeedbackMsg(null), 6000)
      }
    } catch (err: any) {
      setFeedbackMsg({
        text: err.message || 'Network error during bulk operation.',
        type: 'error',
      })
      setTimeout(() => setFeedbackMsg(null), 6000)
    } finally {
      setIsBulkProcessing(false)
    }
  }

  // Filtered & Priority-Sorted listings
  const filteredListings = listings
    .filter((item) => {
      const matchesSearch =
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.address.toLowerCase().includes(search.toLowerCase()) ||
        item.phone.includes(search)
      const matchesCategory = categoryFilter === 'ALL' || item.categoryId === categoryFilter
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'APPROVED'
          ? item.status === 'APPROVED' || item.status === 'published' || item.status === 'approved'
          : statusFilter === 'PENDING'
          ? item.status === 'PENDING' || item.status === 'pending_approval' || item.status === 'draft'
          : item.status === statusFilter)
      return matchesSearch && matchesCategory && matchesStatus
    })
    .sort((a, b) => {
      // 1. Featured first
      if (Boolean(a.isFeatured) !== Boolean(b.isFeatured)) {
        return a.isFeatured ? -1 : 1
      }
      // 2. Display Order ascending (1, 2, 3...)
      const orderA = a.displayOrder !== undefined ? a.displayOrder : 100
      const orderB = b.displayOrder !== undefined ? b.displayOrder : 100
      if (orderA !== orderB) return orderA - orderB
      // 3. Title alphabetical
      return (a.title || '').localeCompare(b.title || '', 'en', { sensitivity: 'base' })
    })

  // Pagination calculation
  const totalPages = Math.ceil(filteredListings.length / itemsPerPage)
  const paginatedListings = filteredListings.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  )

  const selectedCategory =
    categories.find((c) => c.id === formData.categoryId || c.slug === formData.categoryId) ||
    categories[0]

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <AdminHeader
        title="Listings & Businesses Management"
        subtitle="Full directory with dedicated Photo Rows & Galleries — synced live to Website & WhatsApp CRM Flow"
        onRefresh={fetchListings}
        onAddClick={handleOpenCreate}
        addLabel="Add Listing with Photos"
      />

      <div className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto w-full">
        {/* Notification Toast */}
        {feedbackMsg && (
          <div
            className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-semibold shadow-sm ${
              feedbackMsg.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className={`w-4 h-4 ${feedbackMsg.type === 'success' ? 'text-emerald-600' : 'text-red-600'}`} />
              <span>{feedbackMsg.text}</span>
            </div>
            <button onClick={() => setFeedbackMsg(null)} className="p-1 hover:opacity-75">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Filters, Search & View Toggle Toolbar */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-sm">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setCurrentPage(1)
              }}
              placeholder="Search 200+ listings by shop name, phone, or address..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value)
                setCurrentPage(1)
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Categories ({categories.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.telugu} ({c.name})
                </option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value)
                setCurrentPage(1)
              }}
              className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Status</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending</option>
            </select>

            {/* View Mode Toggle: Table View (with photo row/column) vs Grid View */}
            <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded transition-colors ${
                  viewMode === 'table' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Table View (Dedicated Photo Row)"
              >
                <TableIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded transition-colors ${
                  viewMode === 'grid' ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
                title="Card Grid View"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Directory Summary Banner */}
        <div className="bg-white border border-slate-200/80 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 shadow-sm">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
              <ImageIcon className="w-4 h-4" />
              <span>{filteredListings.length} Listings Loaded with Photo Cards</span>
            </span>
            <span className="text-slate-400">&bull;</span>
            <span className="text-slate-600">Showing page {currentPage} of {totalPages || 1}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 border border-slate-200 rounded text-xs font-medium"
            >
              &larr; Prev
            </button>
            <span className="font-mono text-[11px] text-slate-600">{currentPage}/{totalPages || 1}</span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 border border-slate-200 rounded text-xs font-medium"
            >
              Next &rarr;
            </button>
          </div>
        </div>

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="bg-gradient-to-r from-blue-950/90 to-slate-900 border border-blue-600/40 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-lg shadow-blue-950/50 animate-in fade-in slide-in-from-top-1">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white font-bold text-xs shadow-sm">
                {selectedIds.length}
              </span>
              <span className="text-xs font-semibold text-blue-200">
                Listings Selected
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleOpenBulkModal('publish')}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Publish</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenBulkModal('archive')}
                className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition-colors"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>Archive</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenBulkModal('set_category')}
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition-colors"
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Change Category</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenBulkModal('set_featured')}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Toggle Featured</span>
              </button>

              <button
                type="button"
                onClick={clearSelection}
                className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-medium border border-slate-700 transition-colors ml-1"
              >
                Clear Selection
              </button>
            </div>
          </div>
        )}

        {/* LISTINGS CONTAINER */}
        {loading ? (
          <div className="p-16 text-center text-slate-500 text-xs bg-white border border-slate-200/80 rounded-2xl shadow-sm">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
            Loading listings database...
          </div>
        ) : paginatedListings.length === 0 ? (
          <div className="p-16 text-center text-slate-500 text-xs bg-white border border-slate-200/80 rounded-2xl shadow-sm">
            No listings found matching your search.
          </div>
        ) : viewMode === 'table' ? (
          /* ============================================================ */
          /* TABLE VIEW WITH DEDICATED PHOTO ROW / COLUMN                 */
          /* ============================================================ */
          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-slate-700 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                  <tr>
                    <th scope="col" className="py-3 px-3 w-10 text-center font-bold">
                      <input
                        type="checkbox"
                        aria-label="Select all listings on this page"
                        checked={paginatedListings.length > 0 && paginatedListings.every((l) => selectedIds.includes(l.id))}
                        onChange={toggleSelectAllOnPage}
                        className="rounded border-slate-300 bg-white text-emerald-600 focus:ring-0 cursor-pointer"
                      />
                    </th>
                    <th scope="col" className="py-3 px-4 w-32 font-bold text-emerald-700">
                      📸 Photo &amp; Media
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold">
                      Business Details
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold">
                      Category &amp; Location
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold">
                      Contact Numbers
                    </th>
                    <th scope="col" className="py-3 px-4 font-bold">
                      CRM Flow Status
                    </th>
                    <th scope="col" className="py-3 px-4 text-right font-bold">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedListings.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* SELECTION CHECKBOX */}
                      <td className="py-3 px-3 text-center align-top">
                        <input
                          type="checkbox"
                          aria-label={`Select ${item.title}`}
                          checked={selectedIds.includes(item.id)}
                          onChange={() => toggleSelect(item.id)}
                          className="rounded border-slate-300 bg-white text-emerald-600 focus:ring-0 cursor-pointer mt-2"
                        />
                      </td>

                      {/* DEDICATED PHOTO ROW CELL */}
                      <td className="py-3 px-4 align-top">
                        <div className="relative group w-24 h-20 rounded-xl bg-slate-800 overflow-hidden border border-slate-700 shadow shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.coverImage}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform cursor-pointer"
                            onClick={() => setZoomedPhoto({ url: item.coverImage, title: item.title })}
                          />
                          <button
                            type="button"
                            onClick={() => setZoomedPhoto({ url: item.coverImage, title: item.title })}
                            className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white"
                            title="Click to Zoom Photo"
                          >
                            <Maximize2 className="w-4 h-4" />
                          </button>
                          <span className="absolute bottom-1 right-1 bg-black/70 backdrop-blur-sm text-[9px] text-white px-1.5 py-0.5 rounded-md font-bold">
                            📸 {item.gallery?.length || 1}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="text-[10px] text-blue-700 hover:text-blue-900 font-semibold"
                          >
                            Change Photo
                          </button>
                        </div>
                      </td>

                      {/* Business Details */}
                      <td className="py-3 px-4 align-top space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-slate-900 text-xs leading-snug">{item.title}</h4>
                          <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-1.5 py-0.5 rounded border border-blue-200" title={`Display Order: #${item.displayOrder !== undefined ? item.displayOrder : 100}`}>
                            #{item.displayOrder !== undefined ? item.displayOrder : 100}
                          </span>
                          {item.isFeatured && (
                            <span className="text-[9px] bg-amber-50 text-amber-800 font-bold px-1.5 py-0.5 rounded border border-amber-200">
                              Featured
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-600 line-clamp-2">{item.description}</p>
                        <div className="flex items-center gap-3 text-[10px] text-slate-600 pt-0.5">
                          <span>👁️ {item.views} Views</span>
                          <span>💬 {item.whatsappClicks} WA Clicks</span>
                          {item.price && <span className="text-emerald-700 font-semibold">{item.price}</span>}
                        </div>
                      </td>

                      {/* Category & Location */}
                      <td className="py-3 px-4 align-top space-y-1">
                        <span className="inline-block text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {item.categoryName}
                        </span>
                        <p className="text-[11px] text-slate-600 flex items-start gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                          <span>{item.address}</span>
                        </p>
                      </td>

                      {/* Contact Numbers */}
                      <td className="py-3 px-4 align-top space-y-1 font-mono">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <Phone className="w-3.5 h-3.5 text-slate-500" />
                          <span>{item.phone}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{item.whatsapp}</span>
                        </div>
                      </td>

                      {/* CRM Flow Status */}
                      <td className="py-3 px-4 align-top space-y-1.5">
                        <span className="inline-flex items-center gap-1 text-[10px] bg-emerald-50 text-emerald-800 font-semibold px-2 py-0.5 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          Photo Card Bound
                        </span>
                        <div className="text-[10px] text-slate-600">
                          Ready for WhatsApp Auto-Dispatch
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 align-top text-right space-y-2">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleTriggerTestWhatsApp(item)}
                            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold flex items-center gap-1 border border-emerald-200 transition-colors"
                            title="Send Photo Card to WhatsApp"
                          >
                            <Send className="w-3 h-3" />
                            <span>WhatsApp</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg border border-slate-200 transition-colors"
                            title="Edit Listing"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteListing(item.id)}
                            className="p-1.5 text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 transition-colors"
                            title="Delete Listing"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* ============================================================ */
          /* CARD GRID VIEW                                               */
          /* ============================================================ */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {paginatedListings.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm hover:border-slate-300 hover:shadow-sm transition-all flex flex-col"
              >
                {/* Photo Header */}
                <div className="relative h-44 w-full bg-slate-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.coverImage}
                    alt={item.title}
                    className="w-full h-full object-cover cursor-pointer"
                    onClick={() => setZoomedPhoto({ url: item.coverImage, title: item.title })}
                  />
                  <div className="absolute top-2 left-2 bg-white/95 backdrop-blur-sm text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-lg border border-emerald-200/60 shadow-sm">
                    {item.categoryName}
                  </div>
                  <div className="absolute top-2 right-2 z-10 bg-white/95 backdrop-blur-sm p-1 rounded-lg border border-slate-200 shadow-sm">
                    <input
                      type="checkbox"
                      aria-label={`Select ${item.title}`}
                      checked={selectedIds.includes(item.id)}
                      onChange={() => toggleSelect(item.id)}
                      className="rounded border-slate-300 bg-white text-emerald-600 focus:ring-0 cursor-pointer w-3.5 h-3.5 block"
                    />
                  </div>
                  <div className="absolute bottom-2 right-2 bg-white/95 backdrop-blur-sm text-emerald-800 border border-emerald-200/60 text-[10px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-1 shadow-sm">
                    <ImageIcon className="w-3 h-3 text-emerald-600" />
                    <span>Photo Attached</span>
                  </div>
                </div>

                {/* Body Details */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h4 className="font-bold text-xs text-slate-900 line-clamp-1">{item.title}</h4>
                    <p className="text-[11px] text-slate-600 line-clamp-2 mt-1">{item.description}</p>
                    <div className="flex items-center gap-1 text-[11px] text-slate-600 mt-2">
                      <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span className="truncate">{item.address}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-800 font-semibold">{item.phone}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleTriggerTestWhatsApp(item)}
                        className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded text-[11px] font-bold border border-emerald-200 flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>Send</span>
                      </button>
                      <button
                        onClick={() => handleOpenEdit(item)}
                        className="p-1 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteListing(item.id)}
                        className="p-1 text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Bottom Pagination Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-2">
          <span>Total {filteredListings.length} listings in database</span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 bg-white border border-slate-200 disabled:opacity-40 text-slate-700 hover:bg-slate-50 rounded-lg shadow-sm"
            >
              Previous Page
            </button>
            <span className="font-mono">{currentPage} of {totalPages || 1}</span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="px-3 py-1 bg-white border border-slate-200 disabled:opacity-40 text-slate-700 hover:bg-slate-50 rounded-lg shadow-sm"
            >
              Next Page
            </button>
          </div>
        </div>
      </div>

      {/* PHOTO LIGHTBOX MODAL */}
      {zoomedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setZoomedPhoto(null)}
        >
          <div className="relative max-w-2xl w-full bg-white border border-slate-200 rounded-3xl overflow-hidden p-5 space-y-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-slate-900 truncate">{zoomedPhoto.title}</h4>
              <button
                type="button"
                onClick={() => setZoomedPhoto(null)}
                className="p-1 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative h-80 sm:h-96 w-full rounded-2xl overflow-hidden bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={zoomedPhoto.url}
                alt={zoomedPhoto.title}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Dispatched in WhatsApp Bot Flow and Live on choutuppal.in</span>
              <a
                href={zoomedPhoto.url}
                target="_blank"
                rel="noreferrer"
                className="text-blue-700 hover:underline flex items-center gap-1 font-medium"
              >
                <span>View Full Quality</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT MODAL WITH DEDICATED PHOTO ROW */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-5xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-6 text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {editingId ? 'Edit Listing & Photo' : 'Create New Listing with Photos'}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Saved data will reflect immediately on choutuppal.in and WhatsApp Bot Flows
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveListing} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Form Input Fields (Left 7 Cols) */}
              <div className="lg:col-span-7 space-y-4">
                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Listing / Business Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. Sri Sai Ram Automobiles & Multi-Brand Garage"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Category & Village */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Category *
                    </label>
                    <select
                      value={formData.categoryId}
                      onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.telugu} ({c.name})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Village / Location
                    </label>
                    <select
                      value={formData.villageId}
                      onChange={(e) => setFormData({ ...formData, villageId: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                    >
                      {villages.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* DEDICATED PHOTO ROW */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                    <label className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                      <ImageIcon className="w-4 h-4 text-emerald-600" />
                      <span>📸 Cover Photo (Flow &amp; Website Delivery) *</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setIsMediaPickerOpen(true)}
                      className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-300 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm self-start sm:self-auto"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>ఫోటో ఎంచుకోండి లేదా అప్‌లోడ్ చేయండి (Choose / Upload)</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    value={formData.coverImage}
                    onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })}
                    placeholder="https://images.choutuppal.in/uploads/... or /assets/..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 font-mono"
                  />
                  {formData.coverImage && (
                    <div className="h-28 w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={formData.coverImage}
                        alt="Listing Cover Preview"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          ;(e.currentTarget as HTMLImageElement).src = 'https://placehold.co/600x400?text=Invalid+Image+URL'
                        }}
                      />
                    </div>
                  )}
                  {/* Preset Photo Row */}
                  <div className="pt-1">
                    <span className="text-[10px] text-slate-600 block mb-1">Quick Select High-Res Cover:</span>
                    <div className="grid grid-cols-4 gap-1.5">
                      {PRESET_PHOTO_COVERS.slice(0, 4).map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setFormData({ ...formData, coverImage: preset.url })}
                          className={`h-10 rounded border overflow-hidden relative text-left transition-all ${
                            formData.coverImage === preset.url
                              ? 'border-emerald-500 ring-2 ring-emerald-500/30'
                              : 'border-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Phone & WhatsApp */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Calling Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="98480XXXXX"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      WhatsApp Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                      placeholder="98480XXXXX"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Address & Price */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Address / Landmark
                    </label>
                    <input
                      type="text"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      placeholder="Beside Bus Stand, Choutuppal"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Price / Rates
                    </label>
                    <input
                      type="text"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      placeholder="e.g. ₹500 onwards / Available"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Business Description
                  </label>
                  <textarea
                    rows={2}
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Provide services, offerings..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                {/* Toggles */}
                <div className="flex flex-wrap items-center gap-6 pt-1 text-xs text-slate-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.status === 'APPROVED' || formData.status === 'published' || formData.status === 'approved'}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          status: e.target.checked ? 'APPROVED' : 'PENDING',
                        })
                      }
                      className="rounded border-slate-300 text-blue-600 focus:ring-0"
                    />
                    <span className="font-medium">Approved &amp; Published</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isFeatured}
                      onChange={(e) =>
                        setFormData({ ...formData, isFeatured: e.target.checked })
                      }
                      className="rounded border-slate-300 text-amber-500 focus:ring-0"
                    />
                    <span className="font-medium">Featured in WhatsApp Bot</span>
                  </label>
                </div>

                {/* Display Order / Numbering Input */}
                <div className="bg-amber-50/70 p-3 rounded-xl border border-amber-200">
                  <label className="block text-xs font-semibold text-amber-900 mb-1">
                    డిస్‌ప్లే ఆర్డర్ / ర్యాంక్ (Display Order Number):
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      type="number"
                      min="1"
                      max="999"
                      value={formData.displayOrder ?? 100}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          displayOrder: parseInt(e.target.value, 10) || 100,
                        })
                      }
                      className="w-24 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-800 font-bold text-sm focus:border-amber-500 focus:outline-none"
                    />
                    <span className="text-[11px] text-slate-700">
                      (1 = మొదటి స్థానం, 2 = రెండవ స్థానం, 3 = మూడవ స్థానం)
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-600 mt-1">
                    ఈ షాప్ వాట్సాప్ లిస్ట్ మరియు వెబ్‌సైట్ కేటగిరీలో ఏ నంబర్‌లో రావాలో నిర్ణయిస్తుంది.
                  </p>
                </div>
              </div>

              {/* Real-time Dual Preview on Right (Right 5 Cols) */}
              <div className="lg:col-span-5 space-y-4">
                <ListingDualPreview
                  title={formData.title}
                  categoryName={selectedCategory.name}
                  teluguCategory={selectedCategory.telugu}
                  description={formData.description}
                  coverImage={formData.coverImage}
                  phone={formData.phone}
                  whatsapp={formData.whatsapp}
                  address={formData.address}
                  price={formData.price}
                  isFeatured={formData.isFeatured}
                  onSelectPreset={(url) => setFormData({ ...formData, coverImage: url })}
                />
              </div>

              {/* Submit Buttons */}
              <div className="lg:col-span-12 flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-500 hover:to-emerald-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-blue-500/20 disabled:opacity-50"
                >
                  {isSaving ? 'Syncing Photo & Details...' : 'Save & Sync Photo to Flow'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TEST SEND WHATSAPP POPUP */}
      {testSendListing && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl text-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-sm text-slate-900">Test Send Photo Card to WhatsApp</h3>
              </div>
              <button
                onClick={() => setTestSendListing(null)}
                className="text-slate-500 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
              <div className="w-12 h-12 rounded-lg bg-slate-200 overflow-hidden shrink-0 border border-slate-300">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={testSendListing.coverImage}
                  alt={testSendListing.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h5 className="font-semibold text-xs text-slate-900 truncate">{testSendListing.title}</h5>
                <p className="text-[10px] text-emerald-700 font-medium">Photo Card will be delivered in chat</p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Recipient WhatsApp Number
              </label>
              <input
                type="tel"
                value={testSendPhone}
                onChange={(e) => setTestSendPhone(e.target.value)}
                placeholder="9848012345"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTestSendListing(null)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded-xl font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSendingWhatsApp}
                onClick={handleExecuteWhatsAppSend}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingWhatsApp ? 'Sending...' : 'Send Photo Card'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BULK OPERATIONS CONFIRMATION MODAL */}
      {bulkModalAction && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl animate-in zoom-in-95 text-slate-900">
            <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center border ${
                  bulkModalAction === 'publish'
                    ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                    : bulkModalAction === 'archive'
                    ? 'bg-amber-50 text-amber-600 border-amber-200'
                    : bulkModalAction === 'set_category'
                    ? 'bg-purple-50 text-purple-600 border-purple-200'
                    : 'bg-blue-50 text-blue-600 border-blue-200'
                }`}
              >
                {bulkModalAction === 'publish' ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : bulkModalAction === 'archive' ? (
                  <Archive className="w-5 h-5" />
                ) : bulkModalAction === 'set_category' ? (
                  <Tag className="w-5 h-5" />
                ) : (
                  <Sparkles className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Confirm Bulk {bulkModalAction.replace('_', ' ').toUpperCase()}
                </h3>
                <p className="text-[11px] text-slate-600">
                  Targeting {selectedIds.length} selected listing{selectedIds.length > 1 ? 's' : ''}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-700 leading-relaxed">
              {bulkModalAction === 'publish'
                ? `You are about to publish and approve ${selectedIds.length} business listing(s). They will become immediately visible in the directory and synced to WhatsApp search flows.`
                : bulkModalAction === 'archive'
                ? `You are about to archive ${selectedIds.length} business listing(s). Archived listings will be suspended from public view and disabled in WhatsApp auto-replies.`
                : bulkModalAction === 'set_category'
                ? `Reassign the category for ${selectedIds.length} listing(s) simultaneously.`
                : `Toggle the featured promotional status for ${selectedIds.length} listing(s).`}
            </p>

            {/* Category Selector if set_category */}
            {bulkModalAction === 'set_category' && (
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-semibold text-slate-700">Select New Category</label>
                <select
                  value={bulkCategoryTarget}
                  onChange={(e) => setBulkCategoryTarget(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-emerald-500"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.telugu})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Featured Toggle if set_featured */}
            {bulkModalAction === 'set_featured' && (
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-semibold text-slate-700">Featured Promotional State</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkFeaturedTarget(true)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                      bulkFeaturedTarget
                        ? 'bg-blue-600 text-white border-blue-500'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    ⭐ Mark as Featured
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkFeaturedTarget(false)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                      !bulkFeaturedTarget
                        ? 'bg-slate-800 text-white border-slate-700'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    Standard (Unfeatured)
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setBulkModalAction(null)}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs rounded-xl font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBulkProcessing}
                onClick={handleExecuteBulk}
                className={`px-4 py-1.5 text-white text-xs font-bold rounded-lg shadow disabled:opacity-50 ${
                  bulkModalAction === 'publish'
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : bulkModalAction === 'archive'
                    ? 'bg-amber-600 hover:bg-amber-500'
                    : bulkModalAction === 'set_category'
                    ? 'bg-purple-600 hover:bg-purple-500'
                    : 'bg-blue-600 hover:bg-blue-500'
                }`}
              >
                {isBulkProcessing ? 'Processing Operation...' : `Apply Bulk ${bulkModalAction.replace('_', ' ')} (${selectedIds.length})`}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Dedicated Media Picker & Direct R2 Upload Modal */}
      <MediaPickerModal
        isOpen={isMediaPickerOpen}
        onClose={() => setIsMediaPickerOpen(false)}
        onSelect={(url) => setFormData({ ...formData, coverImage: url })}
        currentValue={formData.coverImage}
        title="లిస్టింగ్ కవర్ ఫోటో ఎంచుకోండి (Listing Cover Photo)"
        source="listing"
      />
    </div>
  )
}
