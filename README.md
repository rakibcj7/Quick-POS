# Quick POS

A fast, offline-first **Point of Sale** app for small shops. Built with **Next.js 16 (App Router)**, **TypeScript**, and **Tailwind CSS**. Data is stored locally (localStorage) and synced to **Supabase (PostgreSQL)** — no backend server required.

**Live demo:** https://quick-pos-rakibgamecoc-hue.vercel.app/

---

## Features

- **Sell / POS** — product picker + cart, checkout with BDT (`৳`) currency.
- **Products** — add/edit products, categories (including custom categories), low-stock flags.
- **Sales** — sale history and receipts.
- **Customers** — customer records with dues.
- **Expenses** — track shop expenses.
- **Reports** — sales/expense summaries.
- **Settings** — shop profile, data & backup, theme/language preferences.
- **Auth** — email/password + Google OAuth (Supabase Auth).
- **Responsive UI** — Windows-style desktop frame (collapsible sidebar + top bar) and a mobile bottom nav.

---

## Tech Stack

| Area       | Choice                          |
| ---------- | ------------------------------- |
| Framework  | Next.js 16 (App Router)         |
| Language   | TypeScript (strict)             |
| Styling    | Tailwind CSS                    |
| Icons      | lucide-react                    |
| Auth/DB    | Supabase (PostgreSQL + Auth)    |
| Storage    | localStorage (offline-first)    |

---

## Prerequisites

- **Node.js 18.18+** (Node 20 LTS recommended)
- **npm** (comes with Node)
- A **Supabase** project (free tier is fine)

---

## Run Locally

### 1. Clone & install

```bash
git clone <your-repo-url>
cd "Quick POS"
npm install
```

### 2. Configure environment variables

Copy the example env file and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

> Find these under **Supabase Dashboard → Project Settings → API**.
> The app is build-safe without them, but auth and sync need real values.

### 3. Set up the database

1. Open your Supabase project → **SQL Editor**.
2. Run the contents of [`supabase/schema.sql`](./supabase/schema.sql).
3. Reload the schema:

   ```sql
   notify pgrst, 'reload schema';
   ```

### 4. Enable Google OAuth (optional)

1. Supabase Dashboard → **Authentication → Providers → Google** → enable.
2. Add your OAuth credentials (Client ID / Secret from Google Cloud Console).
3. Set the redirect URL:

   ```
   https://<your-project>.supabase.co/auth/v1/callback
   ```

### 5. Start the dev server

```bash
npm run dev
```

Open **http://localhost:3000**.

---

## Production Build

```bash
npm run build   # type-checks + builds to .next/
npm run start   # serves the production build
```

> There are no `lint` or `test` scripts. `npm run build` is the typecheck.

---

## Deploy

Deploy to **Vercel** (Next.js native):

1. Import the repo into Vercel.
2. Add the `NEXT_PUBLIC_*` environment variables in project settings.
3. Build artifact is `.next/` (not `dist/`). Deploy is automatic.

---

## Project Structure

```
app/                 # App Router routes (pages) + globals.css + layout
  login/ setup/ dashboard/
  products/ sales/ customers/ expenses/ reports/ settings/ more/
components/          # Shared UI (AppShell, Sidebar, BottomNav, Card, ...)
utils/supabase/      # Server + browser Supabase clients
supabase/schema.sql  # Tables + Row Level Security
middleware.ts        # Auth guard (redirects to /login)
tailwind.config.js   # Design tokens (red + lime palette)
```

---

## Notes / Troubleshooting

- **Desktop looks like mobile?** Restart the dev server so Tailwind recompiles the `md:`/`lg:` classes.
- **Settings/Save fails?** Make sure `supabase/schema.sql` has been run (the `public.shops` table must exist).
- **Google login: "Unsupported provider"** → enable the Google provider in the Supabase dashboard (not a code bug).
- Never commit `.env*` files or secrets.

---

## License

Private / proprietary. All rights reserved.