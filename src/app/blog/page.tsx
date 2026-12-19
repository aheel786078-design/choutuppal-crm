import Image from 'next/image'
import Link from 'next/link'
import { BookOpen, Calendar, Eye, ArrowLeft, Share2 } from 'lucide-react'
import { loadStore } from '@/lib/store'
import { sanitizeImageUrl } from '@/lib/home-data'

export const dynamic = 'force-dynamic'

export default async function BlogPage() {
  const store = loadStore()
  const blogList = (store.news || []).filter((n) => n.isPublished !== false)

  return (
    <div className="min-h-screen bg-slate-50/60 pb-6 sm:pb-10">
      {/* HEADER */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-amber-500 text-white py-10 px-4 sm:px-6 lg:px-8 shadow-sm">
        <div className="mx-auto max-w-7xl">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-100 hover:text-white mb-3 transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <div className="flex items-center gap-2">
            <span className="bg-amber-400 text-slate-900 text-[10px] font-black uppercase px-2.5 py-0.5 rounded shadow-sm">
              Local Guides
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black mt-2">
            చౌటుప్పల్ బ్లాగ్స్ &amp; లోకల్ గైడ్స్ (Blogs &amp; Local Guides)
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-blue-50 max-w-2xl">
            In-depth local guides, NH-65 corridor insights, business spotlights, and community stories from Choutuppal Mandal.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8">
        {blogList.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-sm">
            <BookOpen className="h-10 w-10 text-blue-500 mx-auto mb-2" />
            <h3 className="text-base font-bold text-slate-700">No blog posts or local guides published yet.</h3>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {blogList.map((item) => (
              <article
                key={item.id}
                className="bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200 hover:border-blue-200 hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <Link
                    href={`/news/${item.slug || item.id}`}
                    className="block relative h-48 w-full bg-gradient-to-br from-blue-50 to-amber-50 group overflow-hidden"
                  >
                    {item.coverImage ? (
                      <Image
                        src={sanitizeImageUrl(item.coverImage)}
                        alt={item.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center bg-gradient-to-br from-amber-500 to-blue-600">
                        <BookOpen className="h-10 w-10 text-white/90" />
                      </div>
                    )}
                    <div className="absolute top-2.5 left-2.5 bg-amber-500 text-slate-950 text-[10px] font-black uppercase px-2.5 py-0.5 rounded shadow-sm">
                      {item.category || 'Guide'}
                    </div>
                  </Link>

                  <div className="p-5">
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                      <Calendar className="h-3.5 w-3.5 text-amber-500" />
                      <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        {item.views.toLocaleString()} reads
                      </span>
                    </div>

                    <Link href={`/news/${item.slug || item.id}`}>
                      <h2 className="font-extrabold text-slate-900 text-base leading-snug line-clamp-2 hover:text-blue-600 transition">
                        {item.title}
                      </h2>
                    </Link>
                    {item.teluguTitle ? (
                      <h3 className="font-telugu text-xs text-slate-600 font-semibold mt-1 line-clamp-1">
                        {item.teluguTitle}
                      </h3>
                    ) : null}
                    <p className="text-xs text-slate-500 mt-2 line-clamp-3 leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`Check out this local guide: "${item.title}" on https://choutuppal.in/news/${item.slug || item.id}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-slate-500 hover:text-emerald-600 flex items-center gap-1 font-semibold transition"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share on WhatsApp
                  </a>

                  <Link
                    href={`/news/${item.slug || item.id}`}
                    className="text-xs font-black text-blue-600 hover:text-blue-700 flex items-center gap-0.5"
                  >
                    Read Guide →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
