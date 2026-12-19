import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Calendar, Share2, Newspaper } from 'lucide-react'
import { loadStore } from '@/lib/store'
import { sanitizeImageUrl } from '@/lib/home-data'

export const dynamic = 'force-dynamic'

interface NewsPageProps {
  params: Promise<{
    slug: string
  }>
}

export default async function NewsDetailPage({ params }: NewsPageProps) {
  const { slug } = await params
  const store = loadStore()

  const article = (store.news || []).find((n) => n.slug === slug || n.id === slug)

  if (!article) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-slate-50/60 pb-6 sm:pb-10">
      <div className="bg-white border-b border-slate-200 py-3 px-4 sm:px-6 lg:px-8 shadow-sm">
        <div className="mx-auto max-w-4xl flex items-center justify-between text-xs">
          <Link
            href="/news"
            className="inline-flex items-center gap-1.5 text-slate-600 hover:text-blue-600 font-semibold transition"
          >
            <ArrowLeft className="h-4 w-4" /> All News
          </Link>
          <span className="text-blue-700 font-semibold bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200/70">
            {article.category}
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 mt-6">
        <article className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-200 p-5 sm:p-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-3">
            <span className="bg-blue-600 text-white font-bold px-2.5 py-0.5 rounded text-[11px]">
              {article.category}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-amber-500" />
              {new Date(article.createdAt || Date.now()).toLocaleDateString()}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-snug">
            {article.title}
          </h1>

          {article.teluguTitle ? (
            <h2 className="font-telugu text-base text-slate-600 font-bold mt-2">
              {article.teluguTitle}
            </h2>
          ) : null}

          <div className="relative h-64 sm:h-96 w-full rounded-2xl overflow-hidden my-6 bg-gradient-to-br from-blue-50 to-amber-50">
            {article.coverImage ? (
              <Image
                src={sanitizeImageUrl(article.coverImage)}
                alt={article.title}
                fill
                className="object-cover"
              />
            ) : (
              <div className="grid h-full w-full place-items-center gradient-brand">
                <Newspaper className="h-12 w-12 text-white/90" />
              </div>
            )}
          </div>

          <div className="space-y-4 text-sm sm:text-base leading-relaxed text-slate-700 whitespace-pre-line">
            {article.content || article.summary}
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(`Read this news: "${article.title}" on https://choutuppal.in/news/${article.slug}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-xs py-2.5 px-4 rounded-xl transition shadow-sm"
            >
              <Share2 className="h-4 w-4" />
              Share on WhatsApp
            </a>

            <Link
              href="/news"
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              ← Back to Headlines
            </Link>
          </div>
        </article>
      </div>
    </div>
  )
}
