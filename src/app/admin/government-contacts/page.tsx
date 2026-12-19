'use client'

import React, { useState, useEffect } from 'react'
import {
  Landmark,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Search,
  Filter,
  RefreshCw,
  Loader2,
  Phone,
  Eye,
  Edit2,
  Archive,
  ExternalLink,
  Check,
  X,
  Building2,
  FileText,
  MapPin,
  Flame,
  Zap,
  HeartPulse,
  AlertCircle,
  Upload,
  Download,
} from 'lucide-react'
import { AdminHeader } from '@/components/admin/admin-header'
import { GOVT_CONTACT_CATEGORIES, CHOUTUPPAL_MANDAL_VILLAGES } from '@/lib/constants'

export default function GovernmentContactsAdminPage() {
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null)

  const [contacts, setContacts] = useState<any[]>([])
  const [stats, setStats] = useState<any>({
    total: 0,
    published: 0,
    verified: 0,
    pending: 0,
    draft: 0,
    archived: 0,
    overdue: 0,
    emergency: 0,
  })

  // Filter states
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [villageFilter, setVillageFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Modals
  const [showAddModal, setShowAddModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showVerifyModal, setShowVerifyModal] = useState(false)
  const [showPreviewModal, setShowPreviewModal] = useState(false)
  const [showImportModal, setShowImportModal] = useState(false)
  const [activeContact, setActiveContact] = useState<any>(null)

  // CSV Import states
  const [csvInput, setCsvInput] = useState('')
  const [importDryRun, setImportDryRun] = useState(false)
  const [importResult, setImportResult] = useState<any>(null)
  const [isImporting, setIsImporting] = useState(false)

  // Form states
  const [formData, setFormData] = useState<any>({
    name: '',
    designation: '',
    category: 'emergency_helpline',
    subcategory: '',
    phoneNumber: '',
    alternatePhoneNumber: '',
    email: '',
    officeAddress: '',
    district: 'Yadadri Bhuvanagiri',
    mandal: 'Choutuppal',
    village: 'Choutuppal Town',
    ward: '',
    officeHours: '',
    availability: 'office_hours',
    sourceType: 'official_website',
    sourceUrl: '',
    sourceReference: '',
    status: 'draft',
    isEmergency: false,
    isPublicContact: true,
    displayOrder: 100,
    notes: '',
  })
  const [verifySourceType, setVerifySourceType] = useState('official_website')
  const [verifySourceUrl, setVerifySourceUrl] = useState('')
  const [verifySourceRef, setVerifySourceRef] = useState('')
  const [verifyReviewDays, setVerifyReviewDays] = useState(180)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [duplicateWarning, setDuplicateWarning] = useState<any[] | null>(null)

  const fetchData = async () => {
    try {
      setLoading(true)
      setErrorMsg(null)
      const queryParams = new URLSearchParams()
      if (statusFilter !== 'all') queryParams.set('status', statusFilter)
      if (categoryFilter !== 'all') queryParams.set('category', categoryFilter)
      if (villageFilter !== 'all') queryParams.set('village', villageFilter)
      if (searchQuery.trim()) queryParams.set('search', searchQuery.trim())

      const res = await fetch(`/api/admin/government-contacts?${queryParams.toString()}`)
      const resData = await res.json()
      if (resData.success) {
        setContacts(resData.contacts || [])
        if (resData.stats) setStats(resData.stats)
      } else {
        setErrorMsg(resData.error || 'Failed to load government contacts')
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Network error fetching data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [statusFilter, categoryFilter, villageFilter])

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    fetchData()
  }

  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    setErrorMsg(null)
    setDuplicateWarning(null)
    try {
      const res = await fetch('/api/admin/government-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        setActionSuccessMsg(`Created contact: ${data.contact.name}`)
        if (data.hasDuplicates) {
          setDuplicateWarning(data.duplicateWarnings)
        } else {
          setShowAddModal(false)
          resetForm()
        }
        fetchData()
      } else {
        setErrorMsg(data.error || 'Failed to create contact')
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error creating contact')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleUpdateContact = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeContact) return
    setIsSubmitting(true)
    setErrorMsg(null)
    try {
      const res = await fetch(`/api/admin/government-contacts/${activeContact.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (data.success) {
        setActionSuccessMsg(
          data.revertedToPendingVerification
            ? `Updated ${data.contact.name}. Notice: Material changes reverted contact to Pending Verification.`
            : `Updated ${data.contact.name}`
        )
        setShowEditModal(false)
        fetchData()
      } else {
        setErrorMsg(data.error || 'Failed to update contact')
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error updating contact')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleVerifyContact = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeContact) return
    setIsSubmitting(true)
    setErrorMsg(null)
    try {
      const res = await fetch(`/api/admin/government-contacts/${activeContact.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceType: verifySourceType,
          sourceUrl: verifySourceUrl,
          sourceReference: verifySourceRef,
          reviewDays: verifyReviewDays,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setActionSuccessMsg(`Verified ${activeContact.name}`)
        setShowVerifyModal(false)
        fetchData()
      } else {
        setErrorMsg(data.error || 'Verification failed')
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error verifying contact')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleTogglePublish = async (contact: any) => {
    const isPublishing = contact.status !== 'published'
    try {
      const res = await fetch(`/api/admin/government-contacts/${contact.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: isPublishing ? 'publish' : 'unpublish' }),
      })
      const data = await res.json()
      if (data.success) {
        setActionSuccessMsg(isPublishing ? `Published ${contact.name}` : `Unpublished ${contact.name}`)
        fetchData()
      } else {
        setErrorMsg(data.error || 'Action failed')
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error toggling publish state')
    }
  }

  const handleArchive = async (contact: any) => {
    if (!confirm(`Are you sure you want to archive "${contact.name}"?`)) return
    try {
      const res = await fetch(`/api/admin/government-contacts/${contact.id}/archive`, {
        method: 'POST',
      })
      const data = await res.json()
      if (data.success) {
        setActionSuccessMsg(`Archived ${contact.name}`)
        fetchData()
      } else {
        setErrorMsg(data.error || 'Failed to archive')
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error archiving contact')
    }
  }

  const handleExportCsv = () => {
    window.open('/api/admin/government-contacts/export', '_blank')
  }

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!csvInput.trim()) {
      setErrorMsg('Please enter or paste CSV content')
      return
    }
    setIsImporting(true)
    setErrorMsg(null)
    setImportResult(null)
    try {
      const res = await fetch('/api/admin/government-contacts/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          csv: csvInput,
          dryRun: importDryRun,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setImportResult(data)
        if (!importDryRun) {
          setActionSuccessMsg(data.message || `Successfully imported ${data.importedCount} contacts`)
          fetchData()
        }
      } else {
        setErrorMsg(data.error || 'CSV import failed')
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error importing CSV')
    } finally {
      setIsImporting(false)
    }
  }

  const openEditModal = (c: any) => {
    setActiveContact(c)
    setFormData({
      name: c.name,
      designation: c.designation,
      category: c.category,
      subcategory: c.subcategory || '',
      phoneNumber: c.phoneNumber || '',
      alternatePhoneNumber: c.alternatePhoneNumber || '',
      email: c.email || '',
      officeAddress: c.officeAddress || '',
      district: c.district || 'Yadadri Bhuvanagiri',
      mandal: c.mandal || 'Choutuppal',
      village: c.village || 'Choutuppal Town',
      ward: c.ward || '',
      officeHours: c.officeHours || '',
      availability: c.availability || 'office_hours',
      sourceType: c.sourceType || 'official_website',
      sourceUrl: c.sourceUrl || '',
      sourceReference: c.sourceReference || '',
      status: c.status,
      isEmergency: c.isEmergency,
      isPublicContact: c.isPublicContact,
      displayOrder: c.displayOrder ?? 100,
      notes: c.notes || '',
    })
    setShowEditModal(true)
  }

  const openVerifyModal = (c: any) => {
    setActiveContact(c)
    setVerifySourceType(c.sourceType || 'official_website')
    setVerifySourceUrl(c.sourceUrl || '')
    setVerifySourceRef(c.sourceReference || '')
    setVerifyReviewDays(180)
    setShowVerifyModal(true)
  }

  const openPreviewModal = (c: any) => {
    setActiveContact(c)
    setShowPreviewModal(true)
  }

  const resetForm = () => {
    setFormData({
      name: '',
      designation: '',
      category: 'emergency_helpline',
      subcategory: '',
      phoneNumber: '',
      alternatePhoneNumber: '',
      email: '',
      officeAddress: '',
      district: 'Yadadri Bhuvanagiri',
      mandal: 'Choutuppal',
      village: 'Choutuppal Town',
      ward: '',
      officeHours: '',
      availability: 'office_hours',
      sourceType: 'official_website',
      sourceUrl: '',
      sourceReference: '',
      status: 'draft',
      isEmergency: false,
      isPublicContact: true,
      displayOrder: 100,
      notes: '',
    })
    setDuplicateWarning(null)
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <AdminHeader title="Government & Emergency Directory" subtitle="Choutuppal Mandal official contacts & verification workflow" />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
        {/* TOP STATUS ALERTS */}
        {errorMsg && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 flex items-center justify-between text-red-800 text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
            <button onClick={() => setErrorMsg(null)} className="text-red-600 hover:text-red-900">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {actionSuccessMsg && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-center justify-between text-emerald-800 text-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{actionSuccessMsg}</span>
            </div>
            <button onClick={() => setActionSuccessMsg(null)} className="text-emerald-600 hover:text-emerald-900">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* METRICS CARDS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
              <span>Total Contacts</span>
              <Landmark className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-black text-slate-900">{stats.total}</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-emerald-600 text-xs font-semibold">
              <span>Published Live</span>
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-black text-emerald-700">{stats.published}</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-blue-600 text-xs font-semibold">
              <span>Verified</span>
              <ShieldCheck className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-black text-blue-700">{stats.verified}</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-amber-600 text-xs font-semibold">
              <span>Pending Review</span>
              <Clock className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-black text-amber-700">{stats.pending}</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-red-600 text-xs font-semibold">
              <span>Overdue Check</span>
              <AlertTriangle className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-black text-red-700">{stats.overdue}</p>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-3.5 shadow-sm">
            <div className="flex items-center justify-between text-rose-600 text-xs font-semibold">
              <span>Emergency 24x7</span>
              <Flame className="h-4 w-4" />
            </div>
            <p className="mt-2 text-2xl font-black text-rose-700">{stats.emergency}</p>
          </div>
        </div>

        {/* CONTROLS & FILTER BAR */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm">
          {/* Status Tabs */}
          <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/60 text-xs">
            {['all', 'published', 'verified', 'pending_verification', 'draft', 'archived'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg font-semibold capitalize transition cursor-pointer ${
                  statusFilter === st ? 'bg-emerald-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                resetForm()
                setShowAddModal(true)
              }}
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition shadow-sm cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add Contact
            </button>
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold text-xs px-3 py-2 rounded-xl transition shadow-sm cursor-pointer"
              title="Export all contacts to CSV"
            >
              <Download className="h-4 w-4 text-slate-500" /> Export CSV
            </button>
            <button
              onClick={() => {
                setCsvInput('')
                setImportResult(null)
                setShowImportModal(true)
              }}
              className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold text-xs px-3 py-2 rounded-xl transition shadow-sm cursor-pointer"
              title="Import contacts from CSV"
            >
              <Upload className="h-4 w-4 text-slate-500" /> Import CSV
            </button>
            <button
              onClick={fetchData}
              disabled={loading}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl transition shadow-sm cursor-pointer"
              title="Refresh data"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* SEARCH & DROPDOWN FILTERS */}
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 text-slate-800 shadow-sm">
            <Search className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, designation, phone, or office..."
              className="w-full text-xs bg-transparent focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-white border border-slate-200 text-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none font-medium shadow-sm"
          >
            <option value="all">All Categories</option>
            {GOVT_CONTACT_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={villageFilter}
            onChange={(e) => setVillageFilter(e.target.value)}
            className="bg-white border border-slate-200 text-slate-800 rounded-xl px-3 py-2 text-xs focus:outline-none font-medium shadow-sm"
          >
            <option value="all">All Villages (Mandal-Wide)</option>
            {CHOUTUPPAL_MANDAL_VILLAGES.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </form>

        {/* DATA TABLE */}
        <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 border-collapse">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Official / Office</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Location</th>
                  <th className="px-3 py-3">Phone</th>
                  <th className="px-3 py-3">Verification</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100/60">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-blue-400" />
                      Loading government directory records...
                    </td>
                  </tr>
                ) : contacts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                      No government contacts found matching current filters.
                    </td>
                  </tr>
                ) : (
                  contacts.map((c) => {
                    const catMeta = GOVT_CONTACT_CATEGORIES.find((cat) => cat.id === c.category)
                    const isOverdue = c.verificationDueAt && new Date(c.verificationDueAt) <= new Date()

                    return (
                      <tr key={c.id} className="hover:bg-slate-50 transition">
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
                            {c.isEmergency && (
                              <span className="p-0.5 rounded bg-red-50 text-red-600 border border-red-200" title="Emergency Service">
                                <AlertTriangle className="h-3 w-3" />
                              </span>
                            )}
                            <span>{c.name}</span>
                          </div>
                          <div className="text-[11px] text-slate-600">{c.designation}</div>
                        </td>

                        <td className="px-3 py-3.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                            {catMeta ? catMeta.name.split(' ')[0] : c.category}
                          </span>
                        </td>

                        <td className="px-3 py-3.5 text-[11px] text-slate-700">
                          <div className="font-medium">{c.village || 'Choutuppal'}</div>
                          <div className="text-[10px] text-slate-500">{c.district}</div>
                        </td>

                        <td className="px-3 py-3.5">
                          {c.phoneNumber ? (
                            <div className="font-mono text-emerald-700 font-bold text-xs flex items-center gap-1">
                              <Phone className="h-3 w-3" /> {c.phoneNumber}
                            </div>
                          ) : (
                            <span className="text-slate-500 italic text-[11px]">No phone</span>
                          )}
                        </td>

                        <td className="px-3 py-3.5">
                          {c.status === 'verified' || c.status === 'published' ? (
                            isOverdue ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full">
                                <AlertTriangle className="h-2.5 w-2.5 text-red-600" /> Overdue Review
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                                <ShieldCheck className="h-2.5 w-2.5 text-emerald-600" /> Verified
                              </span>
                            )
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                              <Clock className="h-2.5 w-2.5 text-amber-600" /> Pending Review
                            </span>
                          )}
                        </td>

                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                              c.status === 'published'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : c.status === 'verified'
                                ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                : c.status === 'pending_verification'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : c.status === 'draft'
                                ? 'bg-slate-100 text-slate-700 border border-slate-200'
                                : 'bg-rose-50 text-rose-800 border border-rose-200'
                            }`}
                          >
                            {c.status.replace('_', ' ')}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                          {/* Preview Public Card */}
                          <button
                            onClick={() => openPreviewModal(c)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition"
                            title="Preview Public Card"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          {/* Edit Contact */}
                          <button
                            onClick={() => openEditModal(c)}
                            className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition"
                            title="Edit Details"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>

                          {/* Verify Action */}
                          {c.status !== 'verified' && c.status !== 'published' && (
                            <button
                              onClick={() => openVerifyModal(c)}
                              className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition"
                              title="Verify Official Source"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {/* Publish / Unpublish Toggle */}
                          <button
                            onClick={() => handleTogglePublish(c)}
                            className={`p-1.5 rounded-lg transition ${
                              c.status === 'published'
                                ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            }`}
                            title={c.status === 'published' ? 'Unpublish' : 'Publish to Live Directory'}
                          >
                            {c.status === 'published' ? <X className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                          </button>

                          {/* Archive Action */}
                          {c.status !== 'archived' && (
                            <button
                              onClick={() => handleArchive(c)}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition"
                              title="Archive Contact"
                            >
                              <Archive className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* MODAL: ADD / EDIT CONTACT */}
        {(showAddModal || showEditModal) && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white border border-slate-200/80 rounded-2xl text-slate-900 max-w-2xl w-full p-6 shadow-2xl space-y-4 my-8">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Landmark className="h-5 w-5 text-blue-600" />
                  {showAddModal ? 'Add Government Contact' : 'Edit Government Contact'}
                </h3>
                <button
                  onClick={() => {
                    setShowAddModal(false)
                    setShowEditModal(false)
                    setDuplicateWarning(null)
                  }}
                  className="text-slate-500 hover:text-slate-900 p-1 rounded-lg hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {duplicateWarning && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
                  <p className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4 text-amber-600" /> Potential Duplicate Detected:
                  </p>
                  <p className="mt-1">
                    Existing contacts share this phone number or name/category:
                  </p>
                  <ul className="list-disc pl-5 mt-1 space-y-0.5">
                    {duplicateWarning.map((d) => (
                      <li key={d.id}>
                        {d.name} ({d.phone || 'No phone'}) [ID: {d.id}]
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-slate-700">
                    Review above to ensure you are not creating a duplicate official entry.
                  </p>
                </div>
              )}

              <form onSubmit={showAddModal ? handleCreateContact : handleUpdateContact} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Official / Service Name *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Police Control Room / Tahsildar"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Designation / Role *</label>
                    <input
                      type="text"
                      required
                      value={formData.designation}
                      onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                      placeholder="e.g. Mandal Revenue Officer / CI of Police"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Category *</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-blue-500"
                    >
                      {GOVT_CONTACT_CATEGORIES.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Subcategory</label>
                    <input
                      type="text"
                      value={formData.subcategory}
                      onChange={(e) => setFormData({ ...formData, subcategory: e.target.value })}
                      placeholder="e.g. Traffic, Fire Safety, Land Records"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Public Phone / Shortcode</label>
                    <input
                      type="text"
                      value={formData.phoneNumber}
                      onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                      placeholder="e.g. 112 / 100 / 9441348175"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Alternate Phone</label>
                    <input
                      type="text"
                      value={formData.alternatePhoneNumber}
                      onChange={(e) => setFormData({ ...formData, alternatePhoneNumber: e.target.value })}
                      placeholder="e.g. 08694-xxxxxx"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Village</label>
                    <select
                      value={formData.village}
                      onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-blue-500"
                    >
                      {CHOUTUPPAL_MANDAL_VILLAGES.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Availability</label>
                    <select
                      value={formData.availability}
                      onChange={(e) => setFormData({ ...formData, availability: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-blue-500"
                    >
                      <option value="24x7">24x7 (Round the clock)</option>
                      <option value="office_hours">Office Hours (10 AM - 5 PM)</option>
                      <option value="unknown">Unknown</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Office Address</label>
                  <input
                    type="text"
                    value={formData.officeAddress}
                    onChange={(e) => setFormData({ ...formData, officeAddress: e.target.value })}
                    placeholder="e.g. Near Bus Stand, Choutuppal, Yadadri Bhuvanagiri"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Official Source Type</label>
                    <select
                      value={formData.sourceType}
                      onChange={(e) => setFormData({ ...formData, sourceType: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-blue-500"
                    >
                      <option value="official_website">Official Website (.gov.in / .nic.in)</option>
                      <option value="official_document">Official Gazette / Dept Order</option>
                      <option value="authorized_confirmation">Authorized Official Confirmation</option>
                      <option value="other">Other Public Record</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-semibold mb-1">Official Source URL</label>
                    <input
                      type="text"
                      value={formData.sourceUrl}
                      onChange={(e) => setFormData({ ...formData, sourceUrl: e.target.value })}
                      placeholder="e.g. https://112.gov.in"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 py-2 border-t border-slate-200">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isEmergency}
                      onChange={(e) => setFormData({ ...formData, isEmergency: e.target.checked })}
                      className="rounded border-slate-300 bg-white text-red-500 focus:ring-0"
                    />
                    <span className="text-slate-900 font-semibold">Emergency 24x7 Helpline</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.isPublicContact}
                      onChange={(e) => setFormData({ ...formData, isPublicContact: e.target.checked })}
                      className="rounded border-slate-300 bg-white text-blue-500 focus:ring-0"
                    />
                    <span className="text-slate-900 font-semibold">Authorized for Public Release</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddModal(false)
                      setShowEditModal(false)
                    }}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center gap-1.5"
                  >
                    {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    {showAddModal ? 'Save as Draft / Pending' : 'Update Contact'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: VERIFY SOURCE */}
        {showVerifyModal && activeContact && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200/80 rounded-2xl text-slate-900 max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                  Verify Contact Official Source
                </h3>
                <button onClick={() => setShowVerifyModal(false)} className="text-slate-500 hover:text-slate-900">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="text-xs text-slate-600">
                To verify <strong className="text-slate-900">{activeContact.name}</strong>, document the official government portal or authorized evidence before enabling publication.
              </p>

              <form onSubmit={handleVerifyContact} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Source Type *</label>
                  <select
                    value={verifySourceType}
                    onChange={(e) => setVerifySourceType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="official_website">Official Website (.gov.in)</option>
                    <option value="official_document">Official Gazette / Dept Order</option>
                    <option value="authorized_confirmation">Authorized Official Confirmation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Official Source URL</label>
                  <input
                    type="text"
                    value={verifySourceUrl}
                    onChange={(e) => setVerifySourceUrl(e.target.value)}
                    placeholder="https://fire.telangana.gov.in"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Source Reference / Citation</label>
                  <input
                    type="text"
                    value={verifySourceRef}
                    onChange={(e) => setVerifySourceRef(e.target.value)}
                    placeholder="e.g. Telangana State Fire Control Directory 2026"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Re-Verification Policy Window</label>
                  <select
                    value={verifyReviewDays}
                    onChange={(e) => setVerifyReviewDays(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl shadow-sm text-slate-900 px-3 py-2 focus:outline-none focus:border-emerald-500"
                  >
                    <option value={90}>90 Days (Quarterly)</option>
                    <option value={180}>180 Days (Semi-Annual — Recommended)</option>
                    <option value={365}>365 Days (Annual)</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowVerifyModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl font-bold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold flex items-center gap-1.5"
                  >
                    {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    Confirm Verification
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: PREVIEW CARD */}
        {showPreviewModal && activeContact && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200/80 rounded-2xl text-slate-900 max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Eye className="h-5 w-5 text-blue-600" /> Public Card Preview
                </h3>
                <button onClick={() => setShowPreviewModal(false)} className="text-slate-500 hover:text-slate-900">
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* RENDER PUBLIC-FACING CARD */}
              <div className="rounded-2xl bg-white text-slate-900 p-5 border border-slate-200 shadow-md space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                    {activeContact.category}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    ✓ Verified Official
                  </span>
                </div>

                <div>
                  <h4 className="text-base font-bold text-slate-900">{activeContact.name}</h4>
                  <p className="text-xs text-slate-600 font-medium">{activeContact.designation}</p>
                </div>

                <div className="text-xs text-slate-600 space-y-1">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {activeContact.village}, {activeContact.mandal} Mandal
                  </p>
                  {activeContact.officeHours && (
                    <p className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {activeContact.officeHours}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  {activeContact.sourceUrl ? (
                    <a
                      href={activeContact.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-blue-600 flex items-center gap-1 font-semibold"
                    >
                      <ExternalLink className="h-3 w-3" /> Official Source
                    </a>
                  ) : (
                    <span className="text-[11px] text-slate-400">Verified</span>
                  )}

                  {activeContact.phoneNumber ? (
                    <a
                      href={`tel:${activeContact.phoneNumber}`}
                      className="px-3 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-bold flex items-center gap-1"
                    >
                      <Phone className="h-3.5 w-3.5" /> Call {activeContact.phoneNumber}
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400">No phone</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* IMPORT CSV MODAL */}
        {showImportModal && (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200/80 rounded-2xl text-slate-900 max-w-2xl w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <Upload className="h-5 w-5 text-blue-600" />
                  <h3 className="font-bold text-base text-slate-900">Import Government Contacts via CSV</h3>
                </div>
                <button onClick={() => setShowImportModal(false)} className="text-slate-500 hover:text-slate-900">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleImportCsv} className="space-y-4 text-xs">
                <div>
                  <p className="text-slate-700 mb-2">
                    Paste raw CSV data or choose a CSV file. Supported columns:
                  </p>
                  <code className="block bg-slate-50 p-2.5 rounded-lg text-[11px] text-slate-700 border border-slate-200 font-mono overflow-x-auto">
                    name,designation,category,phone_number,village,office_address,office_hours,availability,is_emergency
                  </code>
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Upload CSV File</label>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        const reader = new FileReader()
                        reader.onload = (event) => {
                          setCsvInput((event.target?.result as string) || '')
                        }
                        reader.readAsText(file)
                      }
                    }}
                    className="w-full text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-500 cursor-pointer"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-1">Or Paste CSV Content</label>
                  <textarea
                    rows={8}
                    value={csvInput}
                    onChange={(e) => setCsvInput(e.target.value)}
                    placeholder="name,designation,category,phone_number,village&#10;Sub Inspector,Police SI,police,9848012345,Choutuppal Town"
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl shadow-sm p-3 text-slate-900 font-mono text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <input
                    type="checkbox"
                    id="dryRunCheck"
                    checked={importDryRun}
                    onChange={(e) => setImportDryRun(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="dryRunCheck" className="text-slate-700 font-medium">
                    Dry Run validation only (simulate import without saving to store)
                  </label>
                </div>

                {/* Import Result Summary */}
                {importResult && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                      importResult.errorCount > 0
                        ? 'bg-amber-50 border-amber-200 text-amber-900'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    }`}
                  >
                    <p className="font-bold">{importResult.message}</p>
                    <p>
                      Total Rows: {importResult.totalRows} | Valid: {importResult.importedCount} | Duplicates Flagged:{' '}
                      {importResult.duplicateCount} | Errors: {importResult.errorCount}
                    </p>
                    {importResult.duplicateWarnings?.length > 0 && (
                      <div className="mt-2 text-amber-800">
                        <p className="font-semibold">Duplicate Warnings:</p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {importResult.duplicateWarnings.slice(0, 5).map((w: any, idx: number) => (
                            <li key={idx}>
                              Row {w.rowNumber}: &quot;{w.name}&quot; matches {w.duplicateOf}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {importResult.errors?.length > 0 && (
                      <div className="mt-2 text-red-700">
                        <p className="font-semibold">Row Errors:</p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {importResult.errors.slice(0, 5).map((err: any, idx: number) => (
                            <li key={idx}>
                              Row {err.rowNumber}: {err.message}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowImportModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-xl font-bold transition"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={isImporting || !csvInput.trim()}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-xl font-bold transition flex items-center gap-1.5"
                  >
                    {isImporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    {importDryRun ? 'Run Validation' : 'Import Contacts'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
