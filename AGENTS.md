# Quick POS

Offline-first POS. All CRUD starts in `localStorage` (via `src/services/storage.js`) then syncs to Supabase (PostgreSQL). Client-only Vite app on port 5173; no backend server.

## Commands
- `npm run dev` — `vite` client on port 5173
- `npm run build` — `vite build` → `dist/`
- `npm run preview` — serve `dist/` locally
- `npm run seed` — removed (no seed script)

No test/lint/typecheck scripts exist; none configured.

## Env
- `.env.example`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Google OAuth is configured in the Supabase dashboard (not via env).
- `.env`: copy `.env.example`, fill in Supabase credentials.

## Architecture facts
- ES modules throughout (`"type": "module"`).
- Client-generated id (string) primary keys in Supabase (`uuid` via `uuid-ossp`).
- `storage` entity names: `shop`, `products`, `customers`, `sales`, `sale_items`, `payments`, `expenses`; localStorage keys `quickpos_{entity}`.
- Every localStorage record gets `syncStatus`/`syncedAt` client-only; Supabase tables omit them.
- Sync: `src/services/syncEngine.js` pushes pending records to Supabase via upsert, pulls from Supabase on demand, subscribes to realtime `postgres_changes` per `shop_id`.
- Auth: Supabase Auth (email/password + Google OAuth) via `src/services/supabase.js` + `src/context/AuthContext.jsx`.
- `shops` table has `owner_id` → `auth.users`; all other tables have `shop_id` for multi-tenant RLS scoping.
- Red theme / white bg / black text; PWA installable, offline.

## Quirks
- No Express server; `npm start` removed. Deploy `dist/` as static (Vercel/Netlify).
- Supabase env vars are baked at build time (`import.meta.env.VITE_*`); set them in your host's env, not just `.env`.
- Google OAuth redirect URL must be registered in Supabase: `https://<project>.supabase.co/auth/v1/callback`.
- No TypeScript.
