import { Skeleton, CardGridSkeleton } from '@/components/ui/skeleton'

export default function RootLoading() {
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-4 lg:px-6 space-y-6">
      <Skeleton className="h-48 sm:h-64 w-full rounded-3xl" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
      <CardGridSkeleton count={6} />
    </div>
  )
}
