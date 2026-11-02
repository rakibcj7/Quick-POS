# Quick POS

Offline-first POS. All CRUD lives in `localStorage` (via `src/services/storage.js`); Express/MongoDB exist only for sync (`server/routes/sync.js`). Vite client (port 5173) proxies `/api` to Express (port 3001).

## Commands
- `npm run dev` — runs server + client together via concurrently (`dev:server` + `dev:client`)
- `npm run dev:server` — `node --watch server/index.js`
- `npm run dev:client` — `vite`
- `npm run build` — `vite build` → `dist/`
- `npm start` — production: serves `dist/` + API on `PORT` (default 3001)
- `npm run seed` — `node server/seed.js`

No test/lint/typecheck scripts exist; none configured.

## Env
- `.env.example`: `MONGODB_URI` (default `mongodb://localhost:27017/quickpos`), `PORT` (default 3001). Server starts even if MongoDB unreachable (graceful skip).

## Architecture facts
- ES modules throughout (`"type": "module"`).
- MongoDB `_id` = client-generated id (string), not ObjectId. Upsert by id.
- Sync upload endpoint: `POST /api/sync/upload` with body keyed by entity type (`shop`, `products`, `customers`, `sales`, `saleItems`, `payments`, `expenses`). `GET /api/sync/status` connection check.
- `storage` entity names: `shop`, `products`, `customers`, `sales`, `sale_items`, `payments`, `expenses`; localStorage keys `quickpos_{entity}`.
- Every record gets `syncStatus`/`syncedAt` client-only; MongoDB models omit them.
- Red theme / white bg / black text; yellow pill top-right for pending sync; PWA installable, offline.

## Quirks
- `concurrently -k` kills all on failure.
- Server only serves static in `NODE_ENV=production`.
- No TypeScript.
