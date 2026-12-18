'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Calendar, ChevronRight, BookOpen } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SectionHeading } from './section-heading'

const FALLBACK_BLOG_IMAGE =
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80'

interface BlogGridProps {
  blogs: Array<{
    id: string
    title: string
    slug: string
    excerpt: string | null
    coverImage: string | null
    createdAt: Date | string
  }>
}

export function BlogGrid({ blogs }: BlogGridProps) {
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({})

  if (!blogs || blogs.length === 0) return null

  return (
    <section className="w-full">
      <SectionHeading
        title="Recent Blogs"
        action={
          <Link href="/blog">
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

      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {blogs.slice(0, 8).map((b) => {
          const imgSrc = failedImages[b.id] ? FALLBACK_BLOG_IMAGE : b.coverImage
          return (
            <Link
              key={b.id}
              href={`/blog/${b.slug}`}
              prefetch={true}
              className="hover-lift group flex w-full flex-col justify-between overflow-hidden rounded-2xl glass"
            >
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                  {imgSrc ? (
                    <Image
                      src={imgSrc}
                      alt={b.title}
                      width={800} height={500}
                      loading="lazy"
                      sizes="(max-width: 768px) 50vw, 25vw"
                      onError={() =>
                        setFailedImages((prev) => (prev[b.id] ? prev : { ...prev, [b.id]: true }))
                      }
                      className="h-full w-full object-cover transition group-hover:scale-105"
                    />
                  ) : (
                    <div className="grid h-full w-full place-items-center bg-gradient-to-br from-amber-500 to-blue-600">
                      <BookOpen className="h-7 w-7 text-white" />
                    </div>
                  )}
                  <span className="absolute left-2 top-2 z-10 rounded-full bg-amber-600/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
                    Blog
                  </span>
                </div>

                <div className="p-2.5 sm:p-3.5">
                  <h3 className="line-clamp-2 font-bold text-slate-900 text-xs sm:text-sm md:text-base group-hover:text-blue-600 transition-colors">
                    {b.title}
                  </h3>
                  {b.excerpt ? (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-500">{b.excerpt}</p>
                  ) : null}
                </div>
              </div>

              <div className="px-2.5 sm:px-3.5 pb-2.5 sm:pb-3.5">
                <p className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                  <Calendar className="h-3 w-3 text-amber-500 shrink-0" />
                  {new Date(b.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </p>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
