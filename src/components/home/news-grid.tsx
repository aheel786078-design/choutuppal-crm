'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Calendar, ChevronRight, Newspaper } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SectionHeading } from './section-heading'
import { pickTopicNewsImage } from '@/lib/news-images'

interface NewsGridProps {
  articles: Array<{
    id: string
    title: string
    slug: string
    summary: string | null
    image: string | null
    createdAt: Date | string
  }>
}

export function NewsGrid({ articles }: NewsGridProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({})

  if (!articles || articles.length === 0) return null

  const items = articles.slice(0, 8)
  const isSingle = items.length === 1

  return (
    <section className="w-full">
      <SectionHeading
        title="Latest News"
        action={
          <Link href="/news">
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-blue-600 hover:bg-blue-50"
            >
              View all <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        }
      />

      <div
        className={`mt-4 grid gap-3 sm:gap-4 ${
          isSingle
            ? 'grid-cols-1'
            : items.length === 2
              ? 'grid-cols-2'
              : 'grid-cols-2 md:grid-cols-4'
        }`}
      >
        {items.map((a) => {
          const imgSrc = failedImages[a.id]
            ? pickTopicNewsImage({ title: a.title, summary: a.summary || '', id: `${a.id}_home` })
            : a.image
          return (
            <Link
              key={a.id}
              href={`/news/${a.slug}`}
              prefetch={true}
              className={`hover-lift group flex w-full overflow-hidden rounded-2xl glass ${
                isSingle ? 'flex-col sm:flex-row' : 'flex-col justify-between'
              }`}
            >
              <div className={isSingle ? 'sm:w-2/5 shrink-0' : ''}>
                <div className={`relative w-full overflow-hidden bg-slate-100 ${isSingle ? 'aspect-[16/9] sm:h-full' : 'aspect-[16/10]'}`}>
                  {imgSrc ? (
                    <Image
                      src={imgSrc}
                      alt={a.title}
                      width={800}
                      height={500}
                      loading="lazy"
                      sizes={isSingle ? '(max-width: 768px) 100vw, 40vw' : '(max-width: 768px) 50vw, 25vw'}
                      onError={() =>
                        setFailedImages((prev) => (prev[a.id] ? prev : { ...prev, [a.id]: true }))
                      }
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center gradient-brand">
                      <Newspaper className="h-7 w-7 text-white" />
                    </div>
                  )}
                  <span className="absolute left-2.5 top-2.5 z-10 rounded-full bg-blue-600/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
                    News
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-3 sm:p-4">
                <div>
                  <h3 className="line-clamp-2 font-bold text-slate-900 text-sm sm:text-base group-hover:text-blue-600 transition-colors">
                    {a.title}
                  </h3>
                  {a.summary ? (
                    <p className="mt-1.5 line-clamp-2 text-xs sm:text-sm text-slate-500">{a.summary}</p>
                  ) : null}
                </div>

                <div className="pt-2.5">
                  <p className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                    <Calendar className="h-3 w-3 text-amber-500 shrink-0" />
                    {new Date(a.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </p>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
