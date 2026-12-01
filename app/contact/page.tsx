import type { Metadata } from 'next';
import PublicDocument from '@/components/PublicDocument';

export const metadata: Metadata = {
  title: 'Contact | Quick POS',
  description: 'Contact Horin Life through its website.',
};

export default function ContactPage() {
  return (
    <PublicDocument title="Contact us">
      <p>Visit the Horin Life website to contact us.</p>
      <a href="https://www.horinlife.com" target="_blank" rel="noopener noreferrer" className="w-fit rounded-md border border-outline-variant bg-surface-container-low px-gutter-lg py-gutter-md font-label text-label-lg text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        www.horinlife.com
      </a>
    </PublicDocument>
  );
}
