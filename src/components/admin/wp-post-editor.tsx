'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Bold,
  Italic,
  Underline,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Link2,
  Image as ImageIcon,
  Minus,
  Code2,
  Eye,
  Edit3,
  Save,
  Send,
  Loader2,
  Sparkles,
  Upload,
  RefreshCw,
  Tag,
  Globe,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Trash2,
  EyeOff,
  X,
} from 'lucide-react'
import type { NewsItem, PostComment } from '@/lib/types'
import {
  BLOG_CATEGORIES,
  SUGGESTED_BLOG_TAGS,
  estimateReadingTime,
  sanitizeRichHtml,
  slugifyPost,
  stripHtmlTags,
} from '@/lib/blog-utils'
import { PRESET_PHOTO_COVERS } from '@/lib/constants'

export interface WpPostDraft {
  id?: string
  postType: 'news' | 'blog'
  status: 'draft' | 'published'
  title: string
  teluguTitle: string
  slug: string
  summary: string
  content: string
  coverImage: string
  category: string
  authorName: string
  authorRole: string
  tags: string[]
  featured: boolean
  allowComments: boolean
  seoTitle: string
  seoDescription: string
  focusKeyword: string
  comments?: PostComment[]
}

interface WpPostEditorProps {
  initialPost?: NewsItem | null
  onCancel: () => void
  onSaved: (saved: NewsItem, message: string) => void
}

export function WpPostEditor({ initialPost, onCancel, onSaved }: WpPostEditorProps) {
  const isEditing = Boolean(initialPost?.id)
  const [editorTab, setEditorTab] = useState<'visual' | 'source' | 'preview'>('visual')
  const [saving, setSaving] = useState(false)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [uploadingInline, setUploadingInline] = useState(false)
  const [slugLocked, setSlugLocked] = useState(Boolean(initialPost?.slug))
  const [tagInput, setTagInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [replyDraft, setReplyDraft] = useState('')
  const [moderating, setModerating] = useState(false)

  const [draft, setDraft] = useState<WpPostDraft>(() => ({
    id: initialPost?.id,
    postType: initialPost?.postType === 'blog' ? 'blog' : 'news',
    status: initialPost?.status === 'draft' || initialPost?.isPublished === false ? 'draft' : 'published',
    title: initialPost?.title || '',
    teluguTitle: initialPost?.teluguTitle || '',
    slug: initialPost?.slug || '',
    summary: initialPost?.summary || '',
    content: initialPost?.content ? sanitizeRichHtml(initialPost.content) : '<p>Start writing your article or local guide here...</p>',
    coverImage: initialPost?.coverImage || PRESET_PHOTO_COVERS[6].url,
    category: initialPost?.category || (initialPost?.postType === 'blog' ? 'Local Guides' : 'Local News'),
    authorName: initialPost?.authorName || 'Choutuppal Editorial Team',
    authorRole: initialPost?.authorRole || 'Local News & Guides Desk',
    tags: Array.isArray(initialPost?.tags) ? initialPost.tags : ['Choutuppal'],
    featured: Boolean(initialPost?.featured),
    allowComments: initialPost?.allowComments !== false,
    seoTitle: initialPost?.seoTitle || '',
    seoDescription: initialPost?.seoDescription || '',
    focusKeyword: initialPost?.focusKeyword || '',
    comments: initialPost?.comments || [],
  }))

  const visualRef = useRef<HTMLDivElement | null>(null)
  const coverInputRef = useRef<HTMLInputElement | null>(null)
  const inlineImgInputRef = useRef<HTMLInputElement | null>(null)

  // Hydrate visual editor DOM when entering visual tab
  useEffect(() => {
    if (editorTab === 'visual' && visualRef.current) {
      if (visualRef.current.innerHTML !== draft.content) {
        visualRef.current.innerHTML = draft.content || '<p></p>'
      }
    }
  }, [editorTab]) // eslint-disable-line react-hooks/exhaustive-deps

  const syncVisualToState = () => {
    if (visualRef.current) {
      setDraft((prev) => ({ ...prev, content: visualRef.current?.innerHTML || '' }))
    }
  }

  const handleTitleChange = (val: string) => {
    setDraft((prev) => ({
      ...prev,
      title: val,
      slug: !slugLocked ? slugifyPost(val) : prev.slug,
    }))
  }

  const execVisualCmd = (cmd: string, value?: string) => {
    if (editorTab !== 'visual') return
    visualRef.current?.focus()
    try {
      document.execCommand(cmd, false, value)
      syncVisualToState()
    } catch {
      // ignore unsupported command
    }
  }

  const insertHtmlSnippet = (html: string) => {
    if (editorTab === 'visual') {
      visualRef.current?.focus()
      try {
        document.execCommand('insertHTML', false, html)
        syncVisualToState()
      } catch {
        setDraft((prev) => ({ ...prev, content: `${prev.content}\n${html}` }))
      }
    } else {
      setDraft((prev) => ({ ...prev, content: `${prev.content}\n${html}` }))
    }
  }

  const handleInsertLink = () => {
    const url = window.prompt('Enter URL (https://...):', 'https://')
    if (!url || !url.trim()) return
    const cleanUrl = url.trim()
    if (editorTab === 'visual') {
      const sel = window.getSelection()?.toString()
      if (sel) {
        execVisualCmd('createLink', cleanUrl)
      } else {
        insertHtmlSnippet(`<a href="${cleanUrl}" target="_blank" rel="noopener noreferrer">${cleanUrl}</a>`)
      }
    } else {
      insertHtmlSnippet(`<a href="${cleanUrl}" target="_blank" rel="noopener noreferrer">Link Text</a>`)
    }
  }

  const handleInsertImageUrl = () => {
    const url = window.prompt('Enter Image URL (https://...):', 'https://')
    if (!url || !url.trim()) return
    insertHtmlSnippet(`<figure><img src="${url.trim()}" alt="Article photo" /><figcaption></figcaption></figure><p></p>`)
  }

  const handleUploadImage = async (file: File, target: 'cover' | 'inline') => {
    try {
      if (target === 'cover') setUploadingCover(true)
      else setUploadingInline(true)

      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (data.success && data.url) {
        if (target === 'cover') {
          setDraft((prev) => ({ ...prev, coverImage: data.url }))
        } else {
          insertHtmlSnippet(
            `<figure><img src="${data.url}" alt="${file.name.replace(/\.[^.]+$/, '')}" /></figure><p></p>`
          )
        }
      } else {
        setError(data.error || 'Image upload failed')
      }
    } catch (err: any) {
      setError(err.message || 'Image upload error')
    } finally {
      setUploadingCover(false)
      setUploadingInline(false)
    }
  }

  const addTag = (raw: string) => {
    const clean = raw.replace(/^#/, '').trim()
    if (!clean) return
    setDraft((prev) =>
      prev.tags.some((t) => t.toLowerCase() === clean.toLowerCase())
        ? prev
        : { ...prev, tags: [...prev.tags, clean] }
    )
    setTagInput('')
  }

  const removeTag = (tag: string) => {
    setDraft((prev) => ({ ...prev, tags: prev.tags.filter((t) => t !== tag) }))
  }

  const wordStats = useMemo(() => {
    const plain = stripHtmlTags(draft.content)
    const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0
    return {
      words,
      readingMinutes: estimateReadingTime(draft.content || draft.title),
    }
  }, [draft.content, draft.title])

  const seoChecks = useMemo(() => {
    const effectiveTitle = (draft.seoTitle || draft.title).trim()
    const effectiveDesc = (draft.seoDescription || draft.summary).trim()
    const kw = draft.focusKeyword.trim().toLowerCase()
    return {
      titleOk: effectiveTitle.length >= 25 && effectiveTitle.length <= 68,
      descOk: effectiveDesc.length >= 60 && effectiveDesc.length <= 165,
      kwOk:
        !kw ||
        effectiveTitle.toLowerCase().includes(kw) ||
        stripHtmlTags(draft.content).toLowerCase().includes(kw),
    }
  }, [draft.seoTitle, draft.title, draft.seoDescription, draft.summary, draft.focusKeyword, draft.content])

  const handlePersist = async (targetStatus: 'draft' | 'published') => {
    const currentContent =
      editorTab === 'visual' && visualRef.current
        ? visualRef.current.innerHTML
        : draft.content

    if (!draft.title.trim()) {
      setError('Post title is required before saving.')
      return
    }

    try {
      setSaving(true)
      setError(null)

      const sanitized = sanitizeRichHtml(currentContent)
      const finalSlug = (draft.slug || '').trim() || slugifyPost(draft.title)

      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'news',
          action: isEditing ? 'update' : 'create',
          id: draft.id,
          item: {
            ...(draft.id ? { id: draft.id } : {}),
            postType: draft.postType,
            status: targetStatus,
            isPublished: targetStatus === 'published',
            title: draft.title.trim(),
            teluguTitle: draft.teluguTitle.trim(),
            slug: finalSlug,
            summary: draft.summary.trim() || stripHtmlTags(sanitized).slice(0, 175),
            content: sanitized,
            coverImage: draft.coverImage.trim(),
            category: draft.category,
            authorName: draft.authorName.trim() || 'Choutuppal Editorial Team',
            authorRole: draft.authorRole.trim() || 'Editorial Desk',
            tags: draft.tags,
            featured: draft.featured,
            allowComments: draft.allowComments,
            seoTitle: draft.seoTitle.trim(),
            seoDescription: draft.seoDescription.trim(),
            focusKeyword: draft.focusKeyword.trim(),
          },
        }),
      })

      const data = await res.json()
      if (data.success && data.item) {
        onSaved(
          data.item,
          targetStatus === 'draft'
            ? 'Saved as Draft!'
            : isEditing
              ? 'Post updated & published!'
              : 'New post published live!'
        )
      } else {
        setError(data.error || 'Failed to save post')
      }
    } catch (err: any) {
      setError(err.message || 'Network error saving post')
    } finally {
      setSaving(false)
    }
  }

  const handleModerateComment = async (
    commentAction: 'hide' | 'publish' | 'delete' | 'reply',
    commentId?: string
  ) => {
    if (!draft.id) return
    try {
      setModerating(true)
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'news',
          action: 'moderate_comment',
          id: draft.id,
          commentId,
          commentAction,
          replyText: commentAction === 'reply' ? replyDraft : undefined,
        }),
      })
      const data = await res.json()
      if (data.success) {
        setDraft((prev) => ({ ...prev, comments: data.comments || [] }))
        if (commentAction === 'reply') setReplyDraft('')
      }
    } finally {
      setModerating(false)
    }
  }

  const sanitizedPreview = useMemo(() => sanitizeRichHtml(draft.content), [draft.content])

  return (
    <div className="space-y-4">
      {/* WordPress Top Editor Toolbar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-3 sm:p-4 shadow-sm flex flex-wrap items-center justify-between gap-3 sticky top-2 z-20">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Posts</span>
          </button>

          <span
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase ${
              draft.postType === 'blog'
                ? 'bg-amber-100 text-amber-900'
                : 'bg-blue-100 text-blue-800'
            }`}
          >
            {draft.postType === 'blog' ? 'Blog / Guide' : 'News Article'}
          </span>

          <span
            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
              draft.status === 'published'
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-slate-200 text-slate-700'
            }`}
          >
            {draft.status === 'published' ? 'Published' : 'Draft'}
          </span>
        </div>

        {/* Visual / Source / Preview Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200/80">
            <button
              type="button"
              onClick={() => setEditorTab('visual')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
                editorTab === 'visual' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" /> Visual
            </button>
            <button
              type="button"
              onClick={() => {
                if (editorTab === 'visual') syncVisualToState()
                setEditorTab('source')
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
                editorTab === 'source' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" /> HTML
            </button>
            <button
              type="button"
              onClick={() => {
                if (editorTab === 'visual') syncVisualToState()
                setEditorTab('preview')
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
                editorTab === 'preview' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> Preview
            </button>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => handlePersist('draft')}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Draft</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => handlePersist('published')}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>{isEditing ? 'Update & Publish' : 'Publish Post'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-2.5 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)}>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* WordPress 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN: Writing Canvas */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
            {/* Title + Telugu Subtitle + Permalink */}
            <div className="space-y-3">
              <input
                type="text"
                value={draft.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Add post title (headline)..."
                className="w-full text-xl sm:text-2xl font-black text-slate-900 placeholder:text-slate-300 border-b border-slate-200 pb-2.5 focus:outline-none focus:border-blue-500 bg-transparent"
              />

              <input
                type="text"
                value={draft.teluguTitle}
                onChange={(e) => setDraft({ ...draft, teluguTitle: e.target.value })}
                placeholder="Telugu headline / subtitle (optional)..."
                className="w-full text-sm font-semibold text-blue-800 placeholder:text-slate-300 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 focus:outline-none focus:border-blue-500"
              />

              <div className="flex flex-wrap items-center gap-2 text-[11px] bg-slate-50 border border-slate-200/70 rounded-xl px-3 py-2">
                <span className="font-bold text-slate-500">Permalink:</span>
                <span className="font-mono text-slate-500">
                  https://choutuppal.in/{draft.postType === 'blog' ? 'blog' : 'news'}/
                </span>
                <input
                  type="text"
                  value={draft.slug}
                  onChange={(e) => {
                    setSlugLocked(true)
                    setDraft({ ...draft, slug: slugifyPost(e.target.value) })
                  }}
                  placeholder="auto-generated-slug"
                  className="flex-1 min-w-[140px] bg-white border border-slate-200 rounded-lg px-2 py-0.5 font-mono text-xs text-blue-700 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    setSlugLocked(false)
                    setDraft((prev) => ({ ...prev, slug: slugifyPost(prev.title) }))
                  }}
                  className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 inline-flex items-center gap-1"
                  title="Regenerate slug from title"
                >
                  <RefreshCw className="w-3 h-3" /> Auto
                </button>
              </div>
            </div>

            {/* WordPress Block / Formatting Toolbar */}
            {editorTab !== 'preview' && (
              <div className="flex flex-wrap items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl p-1.5">
                <button
                  type="button"
                  onClick={() =>
                    editorTab === 'visual'
                      ? execVisualCmd('formatBlock', '<h2>')
                      : insertHtmlSnippet('<h2>Section Heading</h2>')
                  }
                  className="p-1.5 rounded-lg hover:bg-white text-slate-700 border border-transparent hover:border-slate-200"
                  title="Heading 2"
                >
                  <Heading2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    editorTab === 'visual'
                      ? execVisualCmd('formatBlock', '<h3>')
                      : insertHtmlSnippet('<h3>Subheading</h3>')
                  }
                  className="p-1.5 rounded-lg hover:bg-white text-slate-700 border border-transparent hover:border-slate-200"
                  title="Heading 3"
                >
                  <Heading3 className="w-4 h-4" />
                </button>
                <span className="w-px h-5 bg-slate-200 mx-0.5" />
                <button
                  type="button"
                  onClick={() =>
                    editorTab === 'visual'
                      ? execVisualCmd('bold')
                      : insertHtmlSnippet('<strong>bold text</strong>')
                  }
                  className="p-1.5 rounded-lg hover:bg-white text-slate-700 border border-transparent hover:border-slate-200"
                  title="Bold"
                >
                  <Bold className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    editorTab === 'visual'
                      ? execVisualCmd('italic')
                      : insertHtmlSnippet('<em>italic text</em>')
                  }
                  className="p-1.5 rounded-lg hover:bg-white text-slate-700 border border-transparent hover:border-slate-200"
                  title="Italic"
                >
                  <Italic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    editorTab === 'visual'
                      ? execVisualCmd('underline')
                      : insertHtmlSnippet('<u>underlined</u>')
                  }
                  className="p-1.5 rounded-lg hover:bg-white text-slate-700 border border-transparent hover:border-slate-200"
                  title="Underline"
                >
                  <Underline className="w-4 h-4" />
                </button>
                <span className="w-px h-5 bg-slate-200 mx-0.5" />
                <button
                  type="button"
                  onClick={() =>
                    editorTab === 'visual'
                      ? execVisualCmd('insertUnorderedList')
                      : insertHtmlSnippet('<ul><li>Point 1</li><li>Point 2</li></ul>')
                  }
                  className="p-1.5 rounded-lg hover:bg-white text-slate-700 border border-transparent hover:border-slate-200"
                  title="Bullet List"
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    editorTab === 'visual'
                      ? execVisualCmd('insertOrderedList')
                      : insertHtmlSnippet('<ol><li>Step 1</li><li>Step 2</li></ol>')
                  }
                  className="p-1.5 rounded-lg hover:bg-white text-slate-700 border border-transparent hover:border-slate-200"
                  title="Numbered List"
                >
                  <ListOrdered className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    editorTab === 'visual'
                      ? execVisualCmd('formatBlock', '<blockquote>')
                      : insertHtmlSnippet('<blockquote><p>Key takeaway or quote...</p></blockquote>')
                  }
                  className="p-1.5 rounded-lg hover:bg-white text-slate-700 border border-transparent hover:border-slate-200"
                  title="Quote / Callout"
                >
                  <Quote className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => insertHtmlSnippet('<hr /><p></p>')}
                  className="p-1.5 rounded-lg hover:bg-white text-slate-700 border border-transparent hover:border-slate-200"
                  title="Divider Line"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-px h-5 bg-slate-200 mx-0.5" />
                <button
                  type="button"
                  onClick={handleInsertLink}
                  className="p-1.5 rounded-lg hover:bg-white text-slate-700 border border-transparent hover:border-slate-200"
                  title="Insert Link"
                >
                  <Link2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleInsertImageUrl}
                  className="p-1.5 rounded-lg hover:bg-white text-slate-700 border border-transparent hover:border-slate-200"
                  title="Insert Image via URL"
                >
                  <ImageIcon className="w-4 h-4" />
                </button>
                <input
                  ref={inlineImgInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleUploadImage(f, 'inline')
                    e.target.value = ''
                  }}
                />
                <button
                  type="button"
                  disabled={uploadingInline}
                  onClick={() => inlineImgInputRef.current?.click()}
                  className="px-2 py-1 rounded-lg hover:bg-white text-blue-700 text-[11px] font-bold border border-transparent hover:border-slate-200 inline-flex items-center gap-1"
                  title="Upload Image into Post"
                >
                  {uploadingInline ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  <span>Add Photo</span>
                </button>
              </div>
            )}

            {/* Editor Surface */}
            {editorTab === 'visual' && (
              <div
                ref={visualRef}
                contentEditable
                suppressContentEditableWarning
                onInput={syncVisualToState}
                onBlur={syncVisualToState}
                className="min-h-[380px] max-h-[640px] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 text-sm text-slate-800 leading-relaxed focus:outline-none focus:border-blue-500
                  [&_h2]:text-xl [&_h2]:font-black [&_h2]:text-slate-900 [&_h2]:mt-5 [&_h2]:mb-2
                  [&_h3]:text-base [&_h3]:font-extrabold [&_h3]:text-slate-900 [&_h3]:mt-4 [&_h3]:mb-1.5
                  [&_p]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-3
                  [&_blockquote]:border-l-4 [&_blockquote]:border-amber-500 [&_blockquote]:bg-amber-50/70 [&_blockquote]:px-3 [&_blockquote]:py-2 [&_blockquote]:my-3 [&_blockquote]:italic
                  [&_a]:text-blue-600 [&_a]:underline [&_img]:rounded-xl [&_img]:my-3 [&_img]:max-h-72 [&_img]:object-cover"
              />
            )}

            {editorTab === 'source' && (
              <textarea
                rows={18}
                value={draft.content}
                onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                placeholder="Write HTML or Markdown (## Heading, **bold**, - bullet list)..."
                className="w-full rounded-2xl border border-slate-200 bg-slate-950 text-emerald-300 p-4 text-xs font-mono leading-relaxed focus:outline-none focus:border-blue-500"
              />
            )}

            {editorTab === 'preview' && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:p-7 space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-blue-600 text-white font-bold">
                    {draft.category}
                  </span>
                  <span className="text-slate-500">
                    {wordStats.readingMinutes} min read • By {draft.authorName}
                  </span>
                </div>
                <h1 className="text-2xl font-black text-slate-900">{draft.title || 'Untitled Post'}</h1>
                {draft.teluguTitle && (
                  <p className="font-telugu text-sm font-bold text-blue-800">{draft.teluguTitle}</p>
                )}
                {draft.coverImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={draft.coverImage}
                    alt={draft.title}
                    className="w-full max-h-72 object-cover rounded-2xl border border-slate-200"
                  />
                )}
                <div
                  className="text-sm text-slate-800 leading-relaxed space-y-3 [&_h2]:text-lg [&_h2]:font-black [&_h3]:text-base [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-4 [&_blockquote]:border-amber-500 [&_blockquote]:bg-amber-50 [&_blockquote]:p-3 [&_img]:rounded-xl"
                  dangerouslySetInnerHTML={{ __html: sanitizedPreview }}
                />
              </div>
            )}

            {/* WordPress Bottom Stats Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-2 border-t border-slate-100">
              <span>
                Words: <strong className="text-slate-800">{wordStats.words}</strong> • Reading time:{' '}
                <strong className="text-slate-800">{wordStats.readingMinutes} min</strong>
              </span>
              <span>Supports HTML blocks, Visual formatting, or Markdown</span>
            </div>
          </div>

          {/* Comment Moderation Inside Post Editor */}
          {isEditing && (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                Reader Comments ({(draft.comments || []).length})
              </h3>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder="Write an official Author reply to this post..."
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  disabled={moderating || !replyDraft.trim()}
                  onClick={() => handleModerateComment('reply')}
                  className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  Reply as Author
                </button>
              </div>

              {(draft.comments || []).length === 0 ? (
                <p className="text-xs text-slate-400">No reader comments on this post yet.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {(draft.comments || []).map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-xl border border-slate-200/80 bg-slate-50 flex flex-wrap items-start justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-[11px]">
                          <strong className="text-slate-900">{c.authorName}</strong>
                          {c.isAdminReply && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 font-bold text-[9px]">
                              Author
                            </span>
                          )}
                          <span className="text-slate-400">
                            {new Date(c.createdAt).toLocaleDateString('en-IN')}
                          </span>
                          {c.status === 'hidden' && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold">
                              Hidden
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-700 mt-1">{c.text}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={moderating}
                          onClick={() =>
                            handleModerateComment(c.status === 'hidden' ? 'publish' : 'hide', c.id)
                          }
                          className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900"
                          title={c.status === 'hidden' ? 'Show comment' : 'Hide comment'}
                        >
                          {c.status === 'hidden' ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          disabled={moderating}
                          onClick={() => handleModerateComment('delete', c.id)}
                          className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50"
                          title="Delete comment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: WordPress Document Inspector & Yoast SEO Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          {/* Publish & Post Type Settings */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">
              Post Settings &amp; Author
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDraft({ ...draft, postType: 'news' })}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                  draft.postType === 'news'
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                News Article
              </button>
              <button
                type="button"
                onClick={() => setDraft({ ...draft, postType: 'blog' })}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition ${
                  draft.postType === 'blog'
                    ? 'bg-amber-400 text-slate-950 border-amber-400'
                    : 'bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                Blog / Guide
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Category</label>
              <select
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              >
                {BLOG_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Author Name</label>
                <input
                  type="text"
                  value={draft.authorName}
                  onChange={(e) => setDraft({ ...draft, authorName: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Author Role</label>
                <input
                  type="text"
                  value={draft.authorRole}
                  onChange={(e) => setDraft({ ...draft, authorRole: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center justify-between gap-2 text-xs text-slate-700 cursor-pointer">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Stick as Featured Hero Post
                </span>
                <input
                  type="checkbox"
                  checked={draft.featured}
                  onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600"
                />
              </label>

              <label className="flex items-center justify-between gap-2 text-xs text-slate-700 cursor-pointer">
                <span className="font-semibold">Allow Reader Comments</span>
                <input
                  type="checkbox"
                  checked={draft.allowComments}
                  onChange={(e) => setDraft({ ...draft, allowComments: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600"
                />
              </label>
            </div>
          </div>

          {/* Featured Image Panel */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Featured Image</h3>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) handleUploadImage(f, 'cover')
                  e.target.value = ''
                }}
              />
              <button
                type="button"
                disabled={uploadingCover}
                onClick={() => coverInputRef.current?.click()}
                className="text-[11px] font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
              >
                {uploadingCover ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                Upload
              </button>
            </div>

            {draft.coverImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={draft.coverImage}
                alt="Featured cover"
                className="w-full h-36 object-cover rounded-xl border border-slate-200"
              />
            )}

            <input
              type="text"
              value={draft.coverImage}
              onChange={(e) => setDraft({ ...draft, coverImage: e.target.value })}
              placeholder="https://..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Tags & Excerpt Panel */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-emerald-600" />
              Tags &amp; Excerpt
            </h3>

            <div className="flex gap-1.5">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ',') {
                    e.preventDefault()
                    addTag(tagInput)
                  }
                }}
                placeholder="Add tag + Enter..."
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => addTag(tagInput)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700"
              >
                Add
              </button>
            </div>

            {draft.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {draft.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-blue-50 text-blue-800 border border-blue-200/80 text-[11px] font-semibold"
                  >
                    #{tag}
                    <button type="button" onClick={() => removeTag(tag)} className="hover:text-rose-600">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-1 pt-1">
              {SUGGESTED_BLOG_TAGS.filter((t) => !draft.tags.includes(t))
                .slice(0, 6)
                .map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => addTag(t)}
                    className="text-[10px] px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-600"
                  >
                    + {t}
                  </button>
                ))}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Excerpt / Summary (shown on cards)
              </label>
              <textarea
                rows={3}
                value={draft.summary}
                onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                placeholder="Write a 1–2 sentence summary..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Yoast-Style SEO Meta & Live Google Snippet Preview */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm space-y-3">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-blue-600" />
              SEO &amp; Google Preview
            </h3>

            {/* Google Search Result Preview Card */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-1">
              <p className="text-[10px] text-emerald-700 font-mono truncate">
                https://choutuppal.in/{draft.postType === 'blog' ? 'blog' : 'news'}/{draft.slug || 'post-slug'}
              </p>
              <p className="text-xs font-bold text-blue-700 line-clamp-1">
                {draft.seoTitle || draft.title || 'Post Title Preview'}
              </p>
              <p className="text-[11px] text-slate-600 line-clamp-2">
                {draft.seoDescription || draft.summary || 'Meta description preview will appear here...'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 text-[10px]">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold ${
                  seoChecks.titleOk ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" /> Title {seoChecks.titleOk ? 'Good' : '25–68 chars'}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold ${
                  seoChecks.descOk ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                }`}
              >
                <CheckCircle2 className="w-3 h-3" /> Desc {seoChecks.descOk ? 'Good' : '60–165 chars'}
              </span>
            </div>

            <input
              type="text"
              value={draft.focusKeyword}
              onChange={(e) => setDraft({ ...draft, focusKeyword: e.target.value })}
              placeholder="Focus keyphrase (e.g. Choutuppal plots)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              value={draft.seoTitle}
              onChange={(e) => setDraft({ ...draft, seoTitle: e.target.value })}
              placeholder="Custom SEO Title (optional)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
            <textarea
              rows={2}
              value={draft.seoDescription}
              onChange={(e) => setDraft({ ...draft, seoDescription: e.target.value })}
              placeholder="Custom SEO Meta Description (optional)"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
