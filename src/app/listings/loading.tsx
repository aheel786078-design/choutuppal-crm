import { Skeleton, CardGridSkeleton } from '@/components/ui/skeleton'

export default function ListingsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-4 lg:px-6 space-y-5">
      <div className="flex flex-wrap gap-3">
        <Skeleton className="h-11 flex-1 min-w-[220px] rounded-xl" />
        <Skeleton className="h-11 w-40 rounded-xl" />
        <Skeleton className="h-11 w-40 rounded-xl" />
      </div>
      <CardGridSkeleton count={9} />
    </div>
  )
}
