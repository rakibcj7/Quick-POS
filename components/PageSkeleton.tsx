import AppShell from '@/components/AppShell';
import { Skeleton, SkeletonText, SkeletonRow, SkeletonCard } from '@/components/Skeleton';

type Variant = 'list' | 'grid' | 'form' | 'detail' | 'pos' | 'dashboard';

type PageSkeletonProps = {
  title: string;
  subtitle?: string;
  back?: string;
  variant?: Variant;
};

export default function PageSkeleton({ title, subtitle, back, variant = 'list' }: PageSkeletonProps) {
  return (
    <AppShell title={title} subtitle={subtitle} back={back} wide={variant === 'pos'}>
      <div className="flex flex-col gap-gutter-lg">
        {variant === 'dashboard' && (
          <>
            <Skeleton className="h-28 w-full rounded-xl" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-surface border border-outline-variant rounded-xl p-gutter-md flex flex-col gap-gutter-sm">
                  <Skeleton className="h-3 w-2/3" />
                  <Skeleton className="h-6 w-1/2" />
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-gutter-sm">
              {Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={i} />)}
            </div>
          </>
        )}

        {variant === 'grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
            {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
          </div>
        )}

        {variant === 'list' && (
          <div className="flex flex-col gap-gutter-sm">
            {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
          </div>
        )}

        {variant === 'form' && (
          <div className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <div className="flex gap-gutter-sm pt-gutter-sm">
              <Skeleton className="h-11 flex-1" />
              <Skeleton className="h-11 flex-1" />
            </div>
          </div>
        )}

        {variant === 'detail' && (
          <>
            <Skeleton className="h-32 w-full rounded-xl" />
            <div className="bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
              <SkeletonText lines={4} />
            </div>
            <div className="flex flex-col gap-gutter-sm">
              {Array.from({ length: 3 }).map((_, i) => <SkeletonRow key={i} />)}
            </div>
          </>
        )}

        {variant === 'pos' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <div className="lg:col-span-7 flex flex-col gap-gutter-md">
              <Skeleton className="h-10 w-full" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
              </div>
            </div>
            <div className="lg:col-span-5 lg:sticky lg:top-24 h-fit bg-surface border border-outline-variant rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
              <Skeleton className="h-5 w-1/2" />
              <SkeletonText lines={5} />
              <Skeleton className="h-11 w-full" />
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}