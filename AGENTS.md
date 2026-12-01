# Quick POS — Agent Guide

This repository is a Next.js 16 App Router point-of-sale app for small shops. It is offline-first: the browser stores cached data and queued writes locally, then synchronizes with Supabase (PostgreSQL) when online. Vercel runs Next.js request handlers on demand; there is no separate always-on application server.

## Commands

- `npm run dev` — Next.js dev server on port 3000.
- `npm run build` — production build and the repository's current TypeScript check. Run after code edits.
- `npm run start` — serve the production build.
- There are currently no lint or test scripts. Do not claim a test suite passed when only `npm run build` ran.

## Environment and secrets

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are read from `.env.local` for local development and from deployment environment settings in production. `.env.example` is the template.
- Never expose or commit `.env`, `.env.local`, or other secret-bearing files. If a secret is committed, advise rotating it in Supabase.
- Configure Supabase Auth's allowed redirect URLs to include the deployed app's `/auth/callback` and local callback URL when testing locally. Google OAuth provider setup and its Supabase callback URL are configured in Supabase, not fixed by app code.

## Current architecture

- `app/` contains the Next.js App Router routes, root layout, and global styles. Protected operational pages are organized under `app/(app)/`; `(app)` is a route group and does not appear in public URLs. React 19 and TypeScript strict mode are used; `@/` maps to the repository root.
- `components/` contains shared UI, app shell, route views, auth and sync UI.
- `hooks/useCachedList.ts` and `lib/clientCache.ts` provide stale-while-revalidate reads backed by localStorage and IndexedDB (`qpos`).
- `lib/outbox.ts` stores offline writes in `qpos:outbox:v1`, replays writes when online, and expects idempotent replay handlers for supported operation types.
- `lib/shop.ts` resolves the active shop on the client and uses shared fetch state plus local cache. Views should call `useShop()`; do not add server-fetched `shopId` props without redesigning the offline flow.
- `utils/supabase/client.ts` creates the browser Supabase client. `utils/supabase/server.ts` creates the server client used by request handlers. Both have build-safe fallback behavior when environment values are absent or placeholders.
- `proxy.ts` is the Next.js 16 Proxy entry point (the project does not use `middleware.ts`). It validates the session when online, sets `x-user-id`/`x-user-name`, preserves the offline pass-through behavior, and contains explicit public-route exceptions. Check its exceptions whenever adding auth or callback routes.
- `components/AuthGuard.tsx` checks the persisted browser session and protects app-shell pages. Protected route pages should wrap content in `<AuthGuard><AppShell>…</AppShell></AuthGuard>`; do not add server-side login redirects or redundant `getUser()` checks to pages.
- Auth code exchange is handled by `app/auth/callback/route.ts`; `/auth/continue` completes regular sign-in client-side. Password recovery redirects through the callback to the public `/reset-password` page. That reset route must remain reachable with the recovery session and must not be redirected to the dashboard before the user can update their password.
- `components/LoadingScreen.tsx` has a module-level `hasBooted` guard so the initial splash only appears once per page-load session. Preserve it unless deliberately redesigning navigation hydration.
- Public legal/help pages live at `/privacy`, `/cookies`, and `/contact`; their shared layout and low-emphasis navigation links are in `components/PublicDocument.tsx` and `components/LegalLinks.tsx`.
- `app/opengraph-image.tsx` generates the app's social share image; root metadata in `app/layout.tsx` sets Open Graph/Twitter cards. Set `NEXT_PUBLIC_SITE_URL` to the canonical deployment origin so crawlers receive absolute image URLs.
- `app/robots.ts` gives crawler guidance. POS routes, auth routes, and reset pages also carry `noindex` metadata. Robots directives are not access control; `proxy.ts`, `AuthGuard`, and Supabase RLS remain responsible for privacy/security.

## Auth and route invariants — change only with explicit auth scope

Treat authentication as a connected flow spanning Supabase, Next.js Proxy, browser storage, callback routes, and page guards. A folder cleanup must not alter these contracts:

1. **Login (`/login`)** owns email/password sign-in, registration, Google OAuth initiation, and recovery-email requests. OAuth and recovery `redirectTo` URLs point to `/auth/callback`; recovery requests carry the `/reset-password` destination.
2. **Callback (`/auth/callback`)** is a Route Handler, not a page. The proxy bypasses it so the PKCE verifier cookie is available untouched. It exchanges Supabase's one-time `code` for a session and routes recovery to `/reset-password`; regular sign-in continues through `/auth/continue`. Preserve query parameters and error routing when changing callback behavior.
3. **Continuation (`/auth/continue`)** is a public client page for completing normal sign-in, fetching the signed-in user/shop, and routing to `/dashboard` or `/setup`. It is also exempted from proxy auth handling while completing that transition.
4. **Password reset (`/reset-password`)** is public at the routing/proxy layer even though it requires the recovery session in the browser. It verifies the persisted session, lets the user update the password, handles invalid/expired links, and must not be sent to `/dashboard` before the password update. Do not wrap it in `AuthGuard` or an authenticated app layout.
5. **Protected operational routes** use `components/AuthGuard.tsx`, which reads the persisted browser session with `getSession()` and redirects signed-out users to `/login`; this makes previously established sessions usable offline. Do not replace it with a server-only `getUser()` gate or put recovery routes behind it.
6. **`proxy.ts`** performs one online `getUser()` validation, redirects only after a reached/explicit unauthenticated response, passes through on network failure, sets user headers, redirects signed-in `/login` visits to `/dashboard`, and skips auth refresh on callback/continuation/reset routes plus the public Open Graph image and `/privacy`, `/cookies`, `/contact`. A matcher or pathname edit can change all routes at once; verify every exception.
7. **Root (`/`)** uses the browser session to route to `/login`, `/dashboard`, or `/setup`. Keep it separate from operational route grouping.

For folder-only reorganization, use Next.js route groups such as `(app)`, whose segment is omitted from URLs. Do not rename URL segments or move `login`, `auth/callback`, `auth/continue`, `reset-password`, `proxy.ts`, Supabase clients, or `AuthGuard` as part of structural cleanup. After a route move, compare the generated route table to the pre-change URL list and verify callback/reset redirects remain byte-for-byte the same paths. A successful build does not prove OAuth or password recovery works; full verification requires real Supabase links/sessions.

## Offline behavior — preserve deliberately

- `public/sw.js` implements route-aware navigation caching under the `quickpos-shell-v4` cache. It is registered by `components/ServiceWorkerRegister.tsx` from `app/layout.tsx`. If changing the worker's caching behavior, bump the cache name and reason through upgrades and offline fallbacks.
- `useCachedQuery` returns `hydrated`; consumers must wait for hydration before rendering loaded UI to avoid cache-related hydration mismatches. `useCachedList` seeds from its `initialData` contract.
- Preserve local cache and outbox compatibility when changing cache keys, payload shapes, operation types, or replay logic. Existing users may have unsynchronized data in IndexedDB/localStorage; do not remove or migrate it without an explicit migration plan.
- A new outbox write operation needs a replay path, idempotent behavior, and consideration of existing queued records.
- `components/SyncStatus.tsx` exposes pending writes and synchronization controls.

## Database and Supabase

- `supabase/schema.sql` is the checked-in schema source of truth. It is designed for repeatable provisioning using `create table if not exists` / `add column if not exists` patterns where applicable; re-run it in the Supabase SQL Editor after schema changes, then refresh PostgREST as described at the file end.
- Supabase Auth and its API mediate database access. Browser requests use the anon/publishable key with the user's session; PostgreSQL RLS is the security boundary. Never put a service-role key in client code or `NEXT_PUBLIC_*` variables.
- Schema changes require checking ownership/RLS policies, foreign keys, indexes, and offline replay behavior. The live database may lag the checked-in schema.
- `supabase/functions/auth-hook/index.ts` is a Deno/Supabase Edge Function, not part of the Next.js build. `tsconfig.json` excludes `supabase/functions` because its `jsr:` imports are not handled by Next's TypeScript check.

## Current UI conventions

- Use the shared `AppShell` for protected app pages; do not hand-roll navigation or page headers. Public auth pages such as login and password reset intentionally use a standalone layout.
- Reuse shared components and Tailwind tokens in `tailwind.config.js`. Keep the mobile-first layout usable on mobile, tablet, and desktop. Currency is BDT via existing formatting helpers.
- Preserve accessible labels, keyboard focus states, loading/empty/error states, and the red/lime visual system when changing UI.
- After changing Tailwind configuration or shell components, restart the dev server if responsive CSS appears stale.

## Repository history and cleanup context

- The active app code is under `app/`, `components/`, `hooks/`, `lib/`, and `utils/`.
- The pre-cleanup tree also contained a Vite-era `src/` app, `index.html`, and `vite.config.js`. They had no active imports, Vite dependencies/scripts, or role in the Next build, so they were removed. Do not restore them unless the project deliberately returns to a Vite architecture.
- Unused UI files `app/components/ClientShell.tsx`, `components/Card.tsx`, and `components/PageHeader.tsx` had no consumers and were removed. `components/Breadcrumb.tsx` is used by `AppShellClient` and remains part of the live shell.
- The old `plan.md` described superseded auth/device and local-data flows; `buildout.txt` was a captured build log. Both were removed to avoid stale instructions. `README.md` was rewritten for the current app.
- An ignored local `dist/` directory existed but was not tracked, so cleanup did not delete or modify it. `dist/` is not the Next deployment artifact.
- Operational route pages have been grouped under `app/(app)/` for organization only. The parenthesized group does not change their URLs; public auth routes and `/` remain at the `app/` root.
- Recent auth history migrated the callback from a client page to a server route (`2ccb3ec`). A later auth refactor intentionally removed single-device enforcement (`7d1b0a3`); old device-management instructions/code must not be reintroduced unless specifically requested. Inspect the current schema and app before relying on older history.

## Scaling and refactor guardrails

- Prefer incremental, reviewable changes grouped by concern. Avoid a wholesale directory move plus behavior changes in one step.
- Before removing a file, verify it has no runtime imports, route/asset references, generated references, deployment use, or needed historical purpose. Static search is evidence, not a complete proof for dynamic imports or operational use.
- Keep Next.js route conventions intact. Before editing Next-specific behavior, read the relevant guide under `node_modules/next/dist/docs/` for the installed version and follow its deprecation notes.
- Do not change storage formats, auth/session transitions, RLS, SQL schema, service-worker lifecycle, or outbox replay contracts as incidental cleanup.
- For structural changes, state the intended architecture and migration impact first; preserve behavior and make each stage buildable. Add tests only when requested or when the user explicitly authorizes a verification plan that includes them.
- Do not remove generated or ignored files just to make the workspace look clean; verify whether tracked and avoid touching user-local state.

## Ignore and deployment notes

- `.gitignore` excludes dependencies, `.next/`, `dist/`, build output, env files, logs, Vercel state, and `next-env.d.ts`. The fact that a path is ignored does not mean it is safe to delete.
- Deploy with Vercel's native Next.js support and configure the public Supabase URL and anon key in deployment settings. Build output is `.next/`; `dist/` is not the Next deployment artifact.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may differ from prior Next.js versions. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the Next package may not be visible from the repository root) before writing code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
