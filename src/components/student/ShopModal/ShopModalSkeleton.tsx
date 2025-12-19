import { Skeleton } from "@/components/ui/skeleton";

export function ShopModalSkeleton() {
  return (
    <div className="flex flex-col h-full">
      {/* Hero skeleton */}
      <div className="relative h-40 flex-shrink-0">
        <Skeleton className="w-full h-full" />
        <div className="absolute bottom-4 left-4 right-4 flex items-end gap-3">
          <Skeleton className="h-16 w-16 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
      </div>

      {/* Tabs skeleton */}
      <div className="border-b p-3 flex gap-4 flex-shrink-0">
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-6 w-16" />
      </div>

      {/* Content skeleton */}
      <div className="flex-1 p-4 space-y-4">
        <Skeleton className="h-48 w-full rounded-lg" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <div className="space-y-2 pt-4">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
      </div>
    </div>
  );
}
