# Quick POS

Offline-first point-of-sale app for small shops. Built with Next.js 16 App Router, React 19, TypeScript, Tailwind CSS, and Supabase Auth/PostgreSQL. The browser keeps cached data and queued writes locally and syncs with Supabase when online; Vercel runs Next.js handlers on demand.

## Features

- Products, sales, customers, suppliers, expenses, reports, and shop settings.
- Supabase email/password and Google sign-in.
- Public privacy, cookie, and contact pages with share preview metadata.
- Local cache and queued writes for offline use.
- Responsive desktop sidebar and mobile bottom navigation.

## Requirements

- Node.js 20 LTS recommended.
- npm.
- A Supabase project for authentication and remote data.

## Local development

```bash
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set these values in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=https://your-production-domain.example
```

The app can build without real values, but authentication and sync require a configured Supabase project. Set `NEXT_PUBLIC_SITE_URL` to the canonical production origin so share preview image URLs are correct. Configure Supabase Auth's allowed redirect URLs for local development and the deployed `/auth/callback` route. Google sign-in also requires enabling the provider in Supabase.

## Database setup

Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor. It is the checked-in schema source of truth. Refresh PostgREST after schema changes using the notification at the end of that file. Confirm RLS policies when adding or changing tables.

## Commands

```bash
npm run dev
npm run build
npm run start
```

`npm run build` is the repository's current TypeScript check and production build. There are no lint or automated test scripts at this time.

## Repository layout

```text
app/                 Next.js root layout, public auth routes, global CSS
app/(app)/           Protected POS routes; route group does not change URLs
app/privacy/         Public privacy policy
app/cookies/         Public browser storage and cookie policy
app/contact/         Public Horin Life website contact link
components/          Shared UI, app shell, route views
hooks/               Cached data hooks
lib/                 Offline cache, outbox, shop, connectivity, translations
utils/supabase/      Browser and server Supabase clients
supabase/schema.sql  Database schema and RLS
supabase/functions/  Supabase Edge Functions (built/deployed separately)
public/              Service worker, icons, manifest, static assets
proxy.ts             Next.js 16 request proxy
```

## Offline and auth notes

- Do not casually change local cache formats, IndexedDB stores, outbox payloads, replay behavior, or service-worker cache names; existing users may have local or queued data.
- `proxy.ts` and `components/AuthGuard.tsx` are part of the two-layer, offline-aware session handling. The callback route exchanges Supabase auth codes. Password recovery redirects through it to the public `/reset-password` page.
- Supabase RLS is the database security boundary. Never expose a service-role key to browser code.
- See [`AGENTS.md`](./AGENTS.md) for implementation constraints and maintenance guidance.

## Deployment

Deploy using Vercel's native Next.js support. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the Vercel project settings. Next.js build output is `.next/`; there is no Vite build in the current app.

## Troubleshooting

- If desktop breakpoints look stale after Tailwind or shell changes, restart `npm run dev`.
- If saves fail, verify the schema was applied and the relevant Supabase RLS policies are present.
- Supabase's “Unsupported provider” error means the provider is not enabled in the Supabase dashboard.

Private / proprietary. All rights reserved.
