# Quick POS

Next.js 16 App Router POS. Offline-first localStorage, syncs to Supabase (PostgreSQL). No backend server.

## Commands
- `npm run dev` — Next dev server on port 3000
- `npm run build` — `next build` → `.next/`
- `npm run start` — `next start` (production)

No test/lint/typecheck scripts configured. Run `npm run build` to typecheck.

## Env
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — set in `.env.local` for dev, and on your host (Vercel/Netlify) for prod.
- Secrets are never committed: `.env` and `.env*.local` are gitignored. `.env.example` is the committed template. If a key was ever pushed, rotate it in Supabase.
- Google OAuth redirect: `https://<project>.supabase.co/auth/v1/callback`

## Architecture
- Next.js 16 App Router: `app/layout.tsx` (root), `app/*/page.tsx` (routes), `middleware.ts` (auth guard)
- `middleware.ts` redirects unauthenticated users to `/login`; protects all routes except `/login` and `/auth/callback`
- Supabase clients: `utils/supabase/server.ts` (server), `utils/supabase/client.ts` (browser) — both return a no-op client if env vars are missing/placeholder (build-safe)
- `src/` is legacy Vite code — not used by the Next.js build; ignore it
- TypeScript strict, `@/` path alias, Tailwind CSS
- React 18 (deprecated in Next.js 16; upgrade to React 19)

## UI / Design System
- **Style**: modern, minimal, professional. Generous whitespace, soft rounded corners, subtle borders/shadows, restrained color use.
- **Colors (red + lime green)** — defined as Tailwind tokens in `tailwind.config.js`:
  - Primary/CTA: `primary` (#dc2626) / `primary-hover` (#b91c1c) / `on-primary` (white) / `primary-container` (#fef2f2) / `primary-tint` (#fee2e2).
  - Accent/positive/active: `accent` (#84cc16) / `on-accent` (#111827) / `accent-container` (#f7fee7) / `on-accent-container` (#4d7c0f).
  - Semantic: `success` (lime), `warning` (#d97706), `error` (#dc2626) — each with `-container` and `on-*` variants.
  - Neutrals: `background` (#f8f8f7), `surface` (white), `surface-container-low/-high`, `on-surface` (#111827), `on-surface-variant` (#6b7280), `outline` (#d1d5db), `outline-variant` (#e5e7eb).
- **Fonts**: Plus Jakarta Sans for all UI text (`font-sans`/`font-body`/`font-headline`/`font-label`/`font-display`/`font-title`), JetBrains Mono for code (`font-mono`). Loaded via `@import` in `app/globals.css`.
- **Tokens**: spacing `gutter-xs/sm/md/lg/xl`, `section`, `page-margin`; sizes `text-display-lg`, `text-headline-lg`, `text-title-lg`, `text-body-lg/md/sm`, `text-label-lg/md/sm`; radius `rounded-sm/md/lg/xl`; transitions `duration-state-change` etc. Reuse these instead of raw values.
- **CSS entry**: `app/globals.css` (Tailwind directives + font import) is imported once in `app/layout.tsx`. Tailwind `content` scans `app/` and `components/`.
- **Conventions**: `components/` holds shared UI (`BottomNav`, `PageHeader`, `Card`, `SyncPill`, `LoadingSpinner`) — extend these first. Currency is BDT via `formatTaka`. Mobile-first with a bottom nav; must look good on desktop/tablet. Every page needs header, primary red CTA, lime accents for positive/active states, and empty/loading/error states. Keep forms accessible (labels, red focus rings).

## Deploy
Deploy to Vercel (Next.js native). Set `NEXT_PUBLIC_*` env vars there. Build artifact is `.next/`, not `dist/`.

## .gitignore
Ignores `node_modules`, `.next/`, `out/`, `dist`, `build`, `.env`, `.env*.local`, logs, `.DS_Store`, `*.pem`, `.vercel`, and `next-env.d.ts`. Never commit build output or secrets.
