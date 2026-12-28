import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-ink/[0.07]",
        className,
      )}
    >
      <div className="absolute inset-0 animate-[shimmer_1.9s_linear_infinite] bg-[linear-gradient(90deg,transparent,rgba(251,248,241,0.85),transparent)] bg-[length:200%_100%]" />
    </div>
  );
}

export function TrackCardSkeleton() {
  return (
    <div className="paper-card bg-paper-3 p-3">
      <Skeleton className="aspect-square w-full rounded-xl" />
      <Skeleton className="mt-3.5 h-4 w-3/4" />
      <Skeleton className="mt-2 h-3 w-1/2" />
    </div>
  );
}

export function TrackGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, index) => (
        <TrackCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function TrackRowSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="flex items-center gap-4 rounded-xl px-3 py-2.5"
        >
          <Skeleton className="h-4 w-4 rounded" />
          <Skeleton className="h-12 w-12 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3 w-1/5" />
          </div>
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function HeaderSkeleton() {
  return (
    <div className="mb-8 space-y-3">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="h-10 w-64 max-w-full" />
      <Skeleton className="h-4 w-80 max-w-full" />
    </div>
  );
}
