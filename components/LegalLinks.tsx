import Link from 'next/link';

const links = [
  { href: '/privacy', label: 'Privacy' },
  { href: '/cookies', label: 'Cookies' },
  { href: '/contact', label: 'Contact' },
];

export default function LegalLinks({ className = '' }: { className?: string }) {
  return (
    <nav aria-label="Legal and contact links" className={`flex flex-wrap items-center justify-center gap-x-gutter-md gap-y-gutter-xs ${className}`}>
      {links.map(({ href, label }) => (
        <Link key={href} href={href} className="rounded-sm text-label-sm text-on-surface-variant/80 underline-offset-4 hover:text-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          {label}
        </Link>
      ))}
    </nav>
  );
}
