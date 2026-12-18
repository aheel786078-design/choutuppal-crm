import { cn } from '@/lib/utils'

interface SectionHeadingProps {
  title: string
  action?: React.ReactNode
  className?: string
  id?: string
}

export function SectionHeading({
  title,
  action,
  className,
  id,
}: SectionHeadingProps) {
  return (
    <div
      id={id}
      className={cn(
        'flex items-center justify-between gap-4 px-0.5',
        className,
      )}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span className="h-6 w-1.5 shrink-0 rounded-full bg-gradient-to-b from-blue-600 to-amber-500" aria-hidden />
        <h2 className="truncate text-lg sm:text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">
          {title}
        </h2>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
