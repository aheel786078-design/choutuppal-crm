import { Skeleton, TableSkeleton } from '@/components/ui/skeleton'

export default function CrmLoading() {
  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto w-full space-y-5">
      <Skeleton className="h-20 w-full rounded-2xl" />
      <TableSkeleton rows={7} />
    </div>
  )
}
