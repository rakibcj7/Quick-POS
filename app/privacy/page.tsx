import type { Metadata } from 'next';
import PublicDocument from '@/components/PublicDocument';

export const metadata: Metadata = {
  title: 'Privacy Policy | Quick POS',
  description: 'How Quick POS handles account, shop, and transaction information.',
};

export default function PrivacyPage() {
  return (
    <PublicDocument title="Privacy Policy">
      <p>Quick POS helps shop owners manage sales and business records. This notice describes the information the app uses to provide those features.</p>
      <section className="flex flex-col gap-gutter-sm">
        <h2>Information used by the app</h2>
        <ul>
          <li>Account details used for sign-in, such as your email address and any name you provide.</li>
          <li>Shop details and records you enter, including products, customers, sales, payments, expenses, and supplier information.</li>
          <li>App and sync data needed to keep records available on your device and synchronize them with your account.</li>
        </ul>
      </section>
      <section className="flex flex-col gap-gutter-sm">
        <h2>How information is stored and used</h2>
        <p>The app stores cached records and pending changes in browser storage so it can continue working when your device is offline. When connected, it synchronizes records with the Quick POS Supabase database. Supabase Auth handles sign-in, and database access is restricted by account and shop security policies.</p>
      </section>
      <section className="flex flex-col gap-gutter-sm">
        <h2>Service providers</h2>
        <p>Quick POS uses Supabase for authentication and database services, and its hosting provider to deliver the app. These providers process information as needed to operate those services.</p>
      </section>
      <section className="flex flex-col gap-gutter-sm">
        <h2>Your choices</h2>
        <p>You can stop using the app and clear its local browser data from your device settings. Clearing browser data may remove records that have not yet synchronized. For questions or requests about information associated with your account, contact Horin Life through the website listed on our contact page.</p>
      </section>
      <p className="text-label-sm text-on-surface-variant">Updated December 1, 2026.</p>
    </PublicDocument>
  );
}
