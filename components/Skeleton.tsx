export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-surface-container-high ${className}`} />;
}

export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <div className="flex flex-col gap-gutter-xs w-full">
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={`h-3 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  );
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-gutter-md bg-surface border border-outline-variant rounded-lg p-gutter-lg">
      <Skeleton className="w-9 h-9 rounded-full shrink-0" />
      <div className="flex flex-col gap-gutter-xs flex-1 min-w-0">
        <Skeleton className="h-3.5 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
      </div>
      <Skeleton className="h-5 w-16 shrink-0" />
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-3 w-1/2" />
      <Skeleton className="h-9 w-full" />
    </div>
  );
}