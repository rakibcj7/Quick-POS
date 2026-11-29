# Quick POS — Build Plan

## Project
Quick POS — offline-first POS MVP for small shops (Bangladeshi Taka, ৳). All CRUD happens instantly in localStorage; data syncs to Supabase (PostgreSQL) on demand or on a schedule. No backend server — deploys to Vercel/Netlify.

## Stack
- Next.js 16 App Router (`app/layout.tsx`, `app/*/page.tsx`)
- React 19, TypeScript strict, `@/` path alias
- Tailwind CSS (`tailwind.config.js`, `app/globals.css`)
- Supabase (PostgreSQL) remote DB — `utils/supabase/server.ts`, `utils/supabase/client.ts` (no-op if env missing, build-safe)
- `src/` is legacy Vite code — not used by Next.js build; ignore it

## Commands
- `npm run dev` — Next dev server on port 3000
- `npm run build` — `next build` → `.next/` (also the only typecheck; no lint/test scripts)
- `npm run start` — `next start` (production)

## Env
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — `.env.local` for dev; set on host for prod. `.env` / `.env*.local` gitignored; `.env.example` is the committed template.
- Google OAuth redirect: `https://<project>.supabase.co/auth/v1/callback`

## Architecture
- `middleware.ts` redirects unauthenticated users to `/login`; protects all routes except `/login` and `/auth/callback`
- Offline-first: localStorage is the primary store. Every record carries `syncStatus` ("pending" | "synced") + `syncedAt`.
- Sync is upload-only (localStorage → Supabase) for the MVP — no download/restore yet.
- Sync triggers: manual "Upload Now" + scheduled auto-sync at an owner-set time (stored in localStorage `qpos_schedule`).
- Pending count badge always visible via `SyncPill` (top-right, yellow). Reminder banner when pending count exceeds threshold (~20) or 24h+ since last sync.
- Theme (`qpos_theme`) and language (`qpos_language`) are localStorage-only (no DB columns).

## Data Model
Remote (Supabase, `supabase/schema.sql`): shops, products, customers, sales, sale_items, payments, expenses — each with RLS scoped to `owner_id = auth.uid()`. Live DB may lack `customers.preferred_app`/`photo_url` and `products.cost_price`/`low_stock` until `ALTER TABLE` is run.

Local (localStorage): per-entity arrays keyed `qpos_{entity}` plus `qpos_shop_photo`, `qpos_schedule`, `qpos_theme`, `qpos_language`.

## UI / Design System
- Red primary (#dc2626) + lime accent (#84cc16), white background (#f8f8f7), black text (#111827). Tailwind tokens defined in `tailwind.config.js`.
- Plus Jakarta Sans (UI), JetBrains Mono (code), imported in `app/globals.css`.
- Tokens: `gutter-xs/sm/md/lg/xl`, `section`, `page-margin`; text/label/headline/display sizes; `rounded-sm/md/lg/xl`; transitions.
- Every page wrapped in `AppShell` (`components/AppShell.tsx`) with `title`, optional `subtitle`, `back`, `wide`. Never hand-roll headers/nav.
- Desktop (md+): collapsible Sidebar (`w-60`/`w-16`), top bar with back + title + `SyncPill`, centered content (`max-w-5xl` / `max-w-6xl` wide). Mobile: sticky header + `BottomNav`.
- Breakpoint `md` (768px). Restart dev server after `tailwind.config.js` or shell changes (stale CSS).

## Shared Components (`components/`)
AppShell, AppShellClient, Sidebar, BottomNav, PageHeader, Card, SyncPill, LoadingSpinner, LoadingScreen, PageSkeleton, Skeleton, Breadcrumb, SignOutButton, NewSaleCart, AddCustomerFormPage, CustomersView, CustomerForm, ProductsList, ProductForm, ProductEditForm, SalesList.

## Pages (`app/`)
- `login/page.tsx` — done
- `setup/page.tsx` — done (shop setup)
- `dashboard/page.tsx` — done
- `more/page.tsx` — verify vs mockup
- `reports/page.tsx` — verify vs mockup
- `sales/page.tsx`, `sales/new/page.tsx`, `sales/[id]/page.tsx` — verify `[id]`
- `products/page.tsx`, `products/new/page.tsx`, `products/[id]/edit/page.tsx`
- `customers/page.tsx`, `customers/new/page.tsx`, `customers/[id]/page.tsx` — verify `[id]`
- `expenses/page.tsx` — verify vs mockup
- `settings/page.tsx` — rebuilt (shop profile photo→localStorage `qpos_shop_photo`, name/phone/address→`shops`; Data & Backup manual upload + auto schedule→`qpos_schedule`; Preferences theme `qpos_theme` + language `qpos_language`; sign out). Reached from **More** tab.
- `auth/callback/page.tsx` — OAuth callback

Current status: login, setup, dashboard done; settings just rebuilt. Remaining to align with mockups: `more`, `reports`, `sales/[id]`, `customers/[id]`, `expenses`.

## Gotchas
- Stale dev server: desktop looks like mobile / icons broken → restart `npm run dev` after `tailwind.config.js` or shell changes.
- DB not provisioned: run `supabase/schema.sql` in Supabase SQL Editor, then `notify pgrst, 'reload schema';`. Without `public.shops`, settings/setup/save fail.
- Column drift: `customers.preferred_app`/`photo_url` and `products.cost_price`/`low_stock` won't persist until `ALTER TABLE`.
- Google OAuth `Unsupported provider` = provider not enabled in Supabase dashboard, not a code bug.
- Don't commit `.env*`, `.next/`, or `next-env.d.ts` (gitignored).
- Always run `npm run build` after edits (only typecheck).

## Deploy
Vercel (Next.js native). Set `NEXT_PUBLIC_*` env vars there. Build artifact is `.next/`, not `dist/`.

## .gitignore
Ignores `node_modules`, `.next/`, `out/`, `dist`, `build`, `.env`, `.env*.local`, logs, `.DS_Store`, `*.pem`, `.vercel`, `next-env.d.ts`. Never commit build output or secrets.

## Verification Plan
Manual:
1. `npm run dev` — confirm app loads, auth redirects to `/login`
2. Shop setup — create shop, verify persists on refresh (localStorage + Supabase)
3. Products/Sales/Customers/Expenses — CRUD instant via localStorage; stock/balance update locally
4. Dashboard — stats reflect all operations; Reports date filter works
5. Sync — pending count shows via `SyncPill`; "Upload Now" → records to Supabase → count drops to 0 → "All synced"; scheduled auto-sync fires at set time
6. Reminder — 20+ pending or 24h+ since last sync → banner appears
7. Persistence — refresh browser, all data intact from localStorage
Build: `npm run build` (typecheck), `npm start` (production serve)

## Remediation Plan (Codebase Audit)

### Phase 1 — Data integrity and offline durability

1. Create an atomic Supabase RPC for sales that inserts/upserts the sale, sale items, payment, decrements stock, and updates customer balance in one transaction.
2. Create equivalent atomic replay operations for opening suppliers/payments and repayments.
3. Replace absolute stock/balance replay payloads with delta or RPC parameters.
4. Generate and persist IDs for every offline insert. Replay every insert as an idempotent upsert on `id`.
5. Rework `persist()` to return and surface durable enqueue failures instead of silently ignoring localStorage quota/private-mode errors.
6. Move the outbox to IndexedDB or another durable store, and add cross-tab synchronization for pending operations.
7. Quarantine operations after `MAX_RETRIES`; expose a manual retry/discard state in `SyncStatus`.

### Phase 2 — Cache and account isolation

1. Fix `useCachedList` so it never writes initial `[]` over the existing cache. Seed only from local/IndexedDB data before refreshing.
2. Correct every list/query fetcher to return errors instead of converting `null` or failed RLS responses into valid cached empty data.
3. Centralize sign-out cleanup: Supabase sign-out, `qpos_shop`, all `qpos:cache:*` entries, IndexedDB cache entries, outbox, and module-level `resolved`/shop state.
4. Add cross-tab cache invalidation and account identity to cache keys where needed.
5. Reset or remove stale `qpos_shop` immediately when no authenticated shop belongs to the current account.

### Phase 3 — Authentication and authorization hardening

1. Update the proxy to distinguish Supabase unreachable/network errors from an explicit unauthenticated result.
2. Wrap `/settings` and `/reports` in `AuthGuard` consistently with the rest of the app.
3. Add `AuthGuard` coverage and route-level checks to every protected App Shell route.
4. Verify and document the Auth Hook secret/signature configuration.
5. Remove caller-controlled session ownership in `register_device`; derive/validate the session ID and owner server-side.
6. Make `session_devices` updates conditional on `owner_id = auth.uid()` and prevent overwriting another user's session row.
7. Add delete enforcement to every device trigger; decide a fail-open/fail-closed rollout policy and document it.

### Phase 4 — Database relational integrity

1. Add database `CHECK` constraints for negative stock, sell/cost prices, balances, payment amounts, sale quantities, and expense amounts where domain rules apply.
2. Verify that repayment `customer_id` belongs to the same `shop_id`.
3. Verify that supplier-payment `supplier_id` belongs to the same `shop_id`.
4. Verify that sale `customer_id` belongs to the same shop and that sale items/products belong to the sale/shop.
5. Remove duplicate `sale_items.remark` migrations and add a consistent migration policy for live-drifted columns.
6. Add composite foreign keys or RPC-level relationship validation where PostgreSQL constraints cannot express the relation directly.

### Phase 5 — Pending feature and UX fixes

1. Queue shop setup/profile writes through `persist()` or explicitly require connectivity before allowing the mutation.
2. Add customer to offline replay payload, including `{ shop_id, ...customer }`.
3. Include optional opening supplier payment in supplier replay and make replay transactional.
4. Add a real expense-create/edit workflow if expense navigation remains enabled.
5. Replace or hide the placeholder Reports page until reporting implementation exists.
6. Ensure `SyncStatus` reports blocked device conflicts and quarantined operations, not only a generic pending count.

### Phase 6 — Verification

1. Add integration tests for:
   - Two offline sales replayed from stale stock and customer balances.
   - Offline customer and supplier replay, including opening payments.
   - Retry/quarantine behavior after server failure.
   - Account switch and logout cache isolation.
   - Network/RLS cache failure behavior.
   - Session rebinding and cross-user device registration.
   - Delete operations under device enforcement.
2. Run `npm run build` after every code change.
3. Apply `supabase/schema.sql` to a disposable Supabase project before live deployment.
4. Deploy and test the Auth Hook and webhook secret/signature configuration.
5. Exercise one offline→online sequence in two browser tabs and on a second browser/device.
6. Restart `npm run dev` after Tailwind or shell changes and retest desktop/mobile breakpoints.
