import type { ReactNode } from 'react';
import Link from 'next/link';
import LegalLinks from '@/components/LegalLinks';

export default function PublicDocument({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="min-h-[100dvh] bg-background px-gutter-lg py-section text-on-surface font-body">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-gutter-xl">
        <header className="flex flex-col gap-gutter-sm border-b border-outline-variant pb-gutter-lg">
          <Link href="/login" className="w-fit font-headline text-title-lg text-on-surface hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Quick POS</Link>
          <h1 className="font-headline text-headline-lg text-on-surface">{title}</h1>
        </header>
        <div className="flex flex-col gap-gutter-lg rounded-xl border border-outline-variant bg-surface p-gutter-lg sm:p-gutter-xl [&_h2]:font-headline [&_h2]:text-title-md [&_h2]:text-on-surface [&_p]:text-body-md [&_p]:leading-relaxed [&_p]:text-on-surface-variant [&_ul]:list-disc [&_ul]:space-y-gutter-xs [&_ul]:pl-gutter-lg [&_li]:text-body-md [&_li]:leading-relaxed [&_li]:text-on-surface-variant">
          {children}
        </div>
        <footer className="border-t border-outline-variant pt-gutter-md">
          <LegalLinks />
        </footer>
      </div>
    </main>
  );
}
