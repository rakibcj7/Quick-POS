# Quick POS

Next.js 16 App Router POS. Offline-first localStorage, syncs to Supabase (PostgreSQL). No backend server.

## Commands
- `npm run dev` — Next dev server on port 3000
- `npm run build` — `next build` → `.next/`
- `npm run start` — `next start` (production)

No test/lint/typecheck scripts configured. Run `npm run build` to typecheck.

## Env
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — set in `.env.local` for dev, and on your host (Vercel/Netlify) for prod. `.env` is gitignored; `.env.local` is tracked.
- Google OAuth redirect: `https://<project>.supabase.co/auth/v1/callback`

## Architecture
- Next.js 16 App Router: `app/layout.tsx` (root), `app/*/page.tsx` (routes), `middleware.ts` (auth guard)
- `middleware.ts` redirects unauthenticated users to `/login`; protects all routes except `/login` and `/auth/callback`
- Supabase clients: `utils/supabase/server.ts` (server), `utils/supabase/client.ts` (browser) — both return a no-op client if env vars are missing/placeholder (build-safe)
- `src/` is legacy Vite code — not used by the Next.js build; ignore it
- TypeScript strict, `@/` path alias, Tailwind CSS
- React 18 (deprecated in Next.js 16; upgrade to React 19)

## Deploy
Deploy to Vercel (Next.js native). Set `NEXT_PUBLIC_*` env vars there. Build artifact is `.next/`, not `dist/`.

## .gitignore
Ignores `node_modules`, `dist`, `.env`.
