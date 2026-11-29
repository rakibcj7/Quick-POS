# Quick POS

Next.js 16 App Router POS. Offline-first: localStorage/IndexedDB + service worker, syncs to Supabase (PostgreSQL). No backend server.

## Commands
- `npm run dev` — Next dev server on port 3000
- `npm run build` — `next build` → `.next/`. **This is the only typecheck** (no lint/test scripts exist). Run it after every edit.
- `npm run start` — `next start` (production)

## Env
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — `.env.local` for dev; set on Vercel for prod. Template in `.env.example`.
- `.env` / `.env*.local` are gitignored; never commit. If a key was pushed, rotate in Supabase.
- Google OAuth redirect: `https://<project>.supabase.co/auth/v1/callback`. `Unsupported provider` = provider not enabled in Supabase dashboard, not a code bug.

## Architecture
- Next.js 16 App Router: `app/layout.tsx` (root), `app/*/page.tsx` (routes). React 19, TypeScript strict, `@/` alias, Tailwind.
- **Auth is two-layer and offline-safe**:
  - `proxy.ts` (Next 16's renamed middleware; there is **no `middleware.ts`**) calls `supabase.auth.getUser()` once, sets `x-user-id`/`x-user-name` headers, redirects to `/login` only when Supabase was reached and there's no session. On network failure it **passes through** (offline) so cached shells load.
  - `components/AuthGuard.tsx` (client) wraps every page; gates on `supabase.auth.getSession()` (persisted, works offline). Pages must render `<AuthGuard><AppShell>…</AppShell></AuthGuard>` and must **not** call `getCurrentUser()`/`getUser()`/`redirect('/login')` server-side.
  - `utils/supabase/user.ts` `getCurrentUser()` reads the `x-user-id` header (set by proxy) — server-only, no token refresh.
- Supabase clients: `utils/supabase/server.ts` (server), `utils/supabase/client.ts` (browser). Both return a no-op stub when env is missing/placeholder (build-safe).
- `src/` is legacy Vite code — **not** used by the Next build; ignore it.
- `tsconfig.json` excludes `supabase/functions` (Deno edge function uses `jsr:` imports that break Next typecheck).

## Offline-first data flow (do not break)
- **Service worker** `public/sw.js` (cache `quickpos-shell-v4`): network-first navigations, caches **each route's HTML under its own URL**; offline falls back to the cached route, then `/`. Bump the cache name when changing SW logic. Registered by `components/ServiceWorkerRegister.tsx` in the root layout.
- **Per-view data**: `hooks/useCachedList.ts` — `useCachedList` (list, seeds from server `initialData`) and `useCachedQuery` (single query). Both are stale-while-revalidate over `lib/clientCache.ts` (localStorage + IndexedDB `qpos`).
  - `useCachedQuery` returns a `hydrated` flag. **Consumers must gate their loaded UI on `hydrated`** (render loading until true) or hydration mismatches occur when cache is present. `useCachedList` is safe without it (seeds from `initialData`).
- **Shop resolution**: `lib/shop.ts` `useShop()` returns `{id,name}` from a shared in-flight fetch + localStorage (`qpos_shop`) + cache. Views take **no `shopId` prop** — they call `useShop()` and gate on `!shopId`. Do not reintroduce server-fetched `shopId` props.
- **Offline writes**: `lib/outbox.ts` `persist(type,payload,run)` queues to `qpos:outbox:v1` on network failure; `flush()` replays (idempotent upserts) and is gated by `checkDevice()`. Add a `replay` case for any new write type. `components/SyncStatus.tsx` shows pending count + upload.
- **Hydration**: `components/LoadingScreen.tsx` uses a module-level `hasBooted` flag so the boot splash shows **once per page-load session**, not on every client navigation. Keep that guard.

## Single-device enforcement
- One active device per account. `lib/device.ts` (`ensureDevice`/`claimDevice`/`checkDevice`) + `components/DeviceGuard.tsx` (conflict modal, rendered inside `AppShellClient`).
- DB: `public.devices` (owner_id PK), `public.session_devices`, `enforce_device()` trigger on write tables, `register_device(p_session_id,p_device_id,p_device_name,p_claim)` RPC. `p_claim=true` (takeover button) overwrites the slot; normal registration never steals it.
- Auth Hook `supabase/functions/auth-hook/index.ts` embeds `device_id` into the JWT; the trigger fails **open** when the claim is absent.
- Setup (user-side, not code): run `supabase/schema.sql`, `supabase functions deploy auth-hook`, set the Before User Token Created hook URL in the Supabase dashboard.

## Database
- `supabase/schema.sql` is the source of truth; run it in the Supabase SQL Editor, then `notify pgrst, 'reload schema';` (already at file end). Tables: shops, products, customers, sales, sale_items, payments, expenses, repayments, suppliers, supplier_payments, devices, session_devices. RLS scopes child tables via `shop_id` ownership.
- Live DB may lag the file (column drift). The schema uses `add column if not exists` / `create table if not exists` so re-running is safe — re-run after adding tables/columns.

## UI / Design System
- **Style**: modern, minimal. Generous whitespace, soft rounded corners, subtle borders/shadows, restrained color.
- **Colors (red + lime)** — Tailwind tokens in `tailwind.config.js`: `primary` (#dc2626)/`primary-hover`/`on-primary`/`primary-container`/`primary-tint`; `accent` (#84cc16)/`on-accent`/`accent-container`/`on-accent-container`; semantic `success`/`warning`/`error` (+`-container`/`on-*`); neutrals `background`/`surface`/`surface-container-low/-high`/`on-surface`/`on-surface-variant`/`outline`/`outline-variant`.
- **Fonts**: Plus Jakarta Sans for UI (`font-sans`/`font-body`/`font-headline`/`font-label`/`font-display`/`font-title`), JetBrains Mono for code (`font-mono`). Loaded via `@import` in `app/globals.css`.
- **Tokens**: spacing `gutter-xs/sm/md/lg/xl`, `section`, `page-margin`; sizes `text-display-lg`/`text-headline-lg`/`text-title-lg`/`text-body-lg/md/sm`/`text-label-lg/md/sm`; radius `rounded-sm/md/lg/xl`; `duration-state-change` etc. Reuse tokens, not raw values.
- **Conventions**: `components/` holds shared UI (`AppShell`/`AppShellClient`/`Sidebar`, `BottomNav`, `PageHeader`, `Card`, `SyncPill`, `LoadingSpinner`) — extend first. Currency is BDT via `formatTaka`. Mobile-first with bottom nav; must look good on desktop/tablet. Every page: header, primary red CTA, lime accents for positive/active, empty/loading/error states, accessible labels + red focus rings.

## Responsive / Desktop (Windows-style) UI
- **One shell for all pages**: wrap every page in `AppShell` (`title`, optional `subtitle`, optional `back` path, `wide`). Never hand-roll headers/nav.
- **Desktop (md+, 768px)**: collapsible left `Sidebar` (`PanelLeft` toggle, `w-60`↔`w-16`), top bar with optional back + title/subtitle + `SyncPill`, centered content (`max-w-5xl`, or `max-w-6xl` when `wide`). `BottomNav` hidden on desktop.
- **Mobile (<md)**: sticky header + `SyncPill`, single column, fixed `BottomNav`. Use `md:hidden` / `hidden md:flex`.
- **Layouts**: responsive grids (`grid-cols-1 md:grid-cols-2 xl:grid-cols-3`); POS two-pane `lg:grid-cols-12` (picker `lg:col-span-7`, cart `lg:col-span-5 lg:sticky lg:top-24`). Detail/form pages must pass `back`.
- After changing `tailwind.config.js` or shell components, **restart `npm run dev`** so Tailwind recompiles `md:`/`lg:` (stale CSS makes desktop look like mobile).

## Avoid / Gotchas
- **Stale dev server**: broken icons/banner/CSS or desktop-looking-like-mobile → restart `npm run dev` (Tailwind didn't recompile). Also kill orphaned port-3000 processes before restarting.
- **DB not provisioned / drift**: run `supabase/schema.sql` (idempotent) in the SQL Editor before testing saves.
- Don't hand-roll headers/nav — use `AppShell`. Don't commit `.env*`, `.next/`, `next-env.d.ts` (gitignored).
- Always `npm run build` after edits (only typecheck).

## Deploy
Vercel (Next.js native). Set `NEXT_PUBLIC_*` env vars there. Build artifact is `.next/`.

## .gitignore
Ignores `node_modules`, `.next/`, `out/`, `dist`, `build`, `.env`, `.env*.local`, logs, `.DS_Store`, `*.pem`, `.vercel`, `next-env.d.ts`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
