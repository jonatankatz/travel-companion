# Travel companion – Madrid & Toledo, Christmas 2026

Mobile-first Hebrew (RTL) PWA for planning and running a trip. Built for Shir & Yoni's Madrid/Toledo trip (Dec 18–22, 2026) and designed to hold more trips later.

## What's inside
- **Home** – countdown, Madrid + Israel time, weather (Open-Meteo), next activity, airport deadline countdown, quick links, prep progress, spending.
- **Itinerary** – 5 day tabs (swipe), timeline, drag-and-drop reorder, tap to edit, move between days, "running late" shift (+15/+30… for everything after, fixed items never move), mark done, favorites, conflict + airport-buffer warnings, day map, Google Maps route, export, undo on every change.
- **Explore** – Leaflet map (OSM/CARTO tiles) with filters, Christmas markets and extra places, "Where am I?" AI guide.
- **Wallet** – reservations with status (confirmed / waitlist / pending / not booked / walk-in…), PDF/image upload (camera or file), preview, full-screen ticket view, download, replace, delete.
- **More** – checklist, food & allergies, expenses (EUR/ILS, manual rate, CSV), shopping list, tips, emergency (112), journal, Madrid Mate AI assistant, settings (cloud sync, trips, JSON export/import that keeps documents and notes).
- **AI guide** – `api/guide.ts` calls Claude (`claude-opus-5-5`) with web search, in Hebrew, 3 lengths, follow-up questions, browser text-to-speech; answers are cached in the trip for offline use.

## Architecture
- Vite + React + TypeScript + Tailwind v4, zustand store, IndexedDB (idb-keyval) local-first storage, vite-plugin-pwa.
- Vercel Functions in `/api` (Web `Request`/`Response` handlers):
  - `api/trip.ts` – GET/PUT the whole trip JSON in Upstash Redis (+10 backups).
  - `api/doc.ts` – private document files (≤4MB) in Redis.
  - `api/guide.ts` – AI guide / assistant.
  - All endpoints require the `x-trip-passcode` header = `TRIP_PASSCODE`.
- Works fully without the cloud ("local mode"); sync is last-write-wins by `updatedAt`.

## Run locally
```bash
npm install
npm run dev        # UI only (api routes need `vercel dev`)
npx vercel dev     # UI + api with env vars
npm test           # vitest
npm run build
```

## Deploy (Vercel)
1. Import this GitHub repo in Vercel (framework: Vite, defaults are fine).
2. Storage → Marketplace → **Upstash for Redis** → connect to the project (adds `KV_REST_API_URL` / `KV_REST_API_TOKEN`).
3. Settings → Environment Variables: `TRIP_PASSCODE`, `ANTHROPIC_API_KEY` and `VITE_CARTO_KEY` (map tiles).
4. Redeploy. Open the site on both phones → More → Settings → enter the passcode → enable sync → Add to Home Screen.

## Adding a trip
Settings → "New trip" creates empty days for a date range. Seed data for a trip lives in `src/seed/` (see `madrid.ts`).
