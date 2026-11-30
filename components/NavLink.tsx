'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSaleGuard } from '@/components/NewSaleCart';
import type { ReactNode } from 'react';

interface NavLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
  title?: string;
  end?: boolean;
}

export default function NavLink({ href, children, className = '', title, end }: NavLinkProps) {
  const router = useRouter();
  const { confirmNavigation } = useSaleGuard();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // Allow new tab/window
    e.preventDefault();
    confirmNavigation(() => router.push(href));
  };

  return (
    <Link
      href={href}
      onClick={handleClick}
      className={className}
      title={title}
    >
      {children}
    </Link>
  );
}