# Quick POS

Offline-first POS. localStorage first, syncs to Supabase (PostgreSQL). Vite client, port 5173. No backend server.

## Commands
- `npm run dev` — vite on 5173
- `npm run build` — vite build → dist/
- `npm run preview` — serve dist/

## Env
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` in `.env` and host. Baked at build time.
- Google OAuth redirect: `https://<project>.supabase.co/auth/v1/callback`

## Architecture
- ES modules (`"type": "module"`)
- localStorage keys: `quickpos_{entity}` (`shop`, `products`, `customers`, `sales`, `sale_items`, `payments`, `expenses`)
- Client records have `syncStatus`/`syncedAt`; Supabase tables omit them
- `src/services/supabase.js` — browser Supabase client
- `src/context/AuthContext.jsx` — Supabase Auth (Google OAuth + email/password)
- `src/services/syncEngine.js` — upsert/pull/realtime per `shop_id`
- RLS: all tables scoped by `shop_id` / `owner_id = auth.uid()`

## Deploy
Static `dist/` to Vercel/Netlify. Set `VITE_*` vars there.
