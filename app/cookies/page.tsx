import type { Metadata } from 'next';
import PublicDocument from '@/components/PublicDocument';

export const metadata: Metadata = {
  title: 'Cookie and Storage Policy | Quick POS',
  description: 'How Quick POS uses browser storage and authentication cookies.',
};

export default function CookiesPage() {
  return (
    <PublicDocument title="Cookie and Storage Policy">
      <p>Quick POS uses browser storage and essential authentication cookies to provide sign-in, offline access, and synchronization.</p>
      <section className="flex flex-col gap-gutter-sm">
        <h2>Authentication cookies</h2>
        <p>Supabase's authentication integration uses cookies to maintain your sign-in session and complete secure sign-in callbacks. These are used to provide the service you request.</p>
      </section>
      <section className="flex flex-col gap-gutter-sm">
        <h2>Local browser storage</h2>
        <p>The app uses localStorage and IndexedDB to remember preferences, cache shop data, and queue changes while offline. A service worker also stores app files and visited routes so the app can load without a network connection.</p>
      </section>
      <section className="flex flex-col gap-gutter-sm">
        <h2>Managing stored data</h2>
        <p>You can clear cookies and site data using your browser settings. Clearing them can sign you out and may remove cached or unsynchronized records from this device.</p>
      </section>
      <p className="text-label-sm text-on-surface-variant">Updated December 1, 2026.</p>
    </PublicDocument>
  );
}
