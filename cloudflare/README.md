# Gaana Edge Music API (Cloudflare Workers & Pages)

Production-ready Gaana Music API built on standard Web Fetch APIs with zero Node-only dependencies and built-in Cloudflare Edge caching (`caches.default`).

## Deploy to Cloudflare Workers

```bash
npm install
npx wrangler dev          # Local preview at http://localhost:8787
npx wrangler deploy       # Deploy globally to *.workers.dev
```

## Deploy to Cloudflare Pages

Create a `public/index.html` (or build your frontend into `public/`) and deploy with Pages Functions (`functions/api/[[route]].ts` handles all `/api/*` routes automatically):

```bash
mkdir -p public && echo "<h1>Gaana Edge API</h1>" > public/index.html
npx wrangler pages dev public
npx wrangler pages deploy public
```

## Endpoints

- `GET /api/charts?lang=Tamil&country=in&category=all` — Live Gaana Charts (`songs`, `albums`, `playlists`, `artists`, `topMovers`)
- `GET /api/new-songs?lang=Tamil` — New Songs & Top Charts (`Tamil`, `Malayalam`, `English`, `Hindi`, `Telugu`, `Kannada`)
- `GET /api/moods-genres` & `?seokey=romance` — Moods, Genres & Curated Collections
- `GET /api/albums?lang=Hindi` & `?seokey=aashiqui-2` — Top/New Albums & Full Tracklists
- `GET /api/artists?lang=All&page=0` & `?seokey=anirudh-ravichander` — Top Artists & Artist Details
- `GET /api/playlists?lang=Tamil&category=top-charts` & `?seokey=gaana-dj-tamil-top-50-2` — Playlists & Full Tracklists
- `GET /api/radio?category=popular` & `?seokey=love-hits-1` — Radio Stations (`popular`, `artist`, `mood`, `latest`) & Live Track Queues
- `GET /api/podcasts` & `?seokey=riyas-retro-season-1` — Podcast Directory & Show Details
- `GET /api/song?seokey=tum-hi-ho` — Track Metadata
- `GET /api/search?q=anirudh&page=0` — Unified Search (Tracks, Albums, Playlists, Artists)
