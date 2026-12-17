# Gaana Edge Music API (Cloudflare Workers & Pages)

Production-ready Gaana Music API built on standard Web Fetch APIs with zero Node-only dependencies and built-in Cloudflare Edge caching (`caches.default`).

## Deploy to Cloudflare Pages (Zero Config)

`wrangler.toml`, `public/index.html`, and `functions/api/[[route]].ts` are ready out of the box:

```bash
npm install
npx wrangler pages dev public
npx wrangler pages deploy public
```

If connecting the full repository to Cloudflare Pages via Git:
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- Root `functions/api/[[route]].ts` and `wrangler.toml` are picked up automatically.

## Deploy to Cloudflare Workers

```bash
npm install
npx wrangler dev -c wrangler.worker.toml
npx wrangler deploy -c wrangler.worker.toml
```

## Endpoints

- `GET /api/charts?lang=Tamil&country=in&category=all` — Live Gaana Charts (`songs`, `albums`, `playlists`, `artists`, `topMovers`) across all 16 languages
- `GET /api/new-songs?lang=Tamil&page=0&pages=3` (alias `/api/new-releases`) — New Songs & Releases with decrypted HLS streams
- `GET /api/old-songs?lang=Tamil&page=1&pages=3` — Classic & Retro Songs across all languages
- `GET /api/moods-genres` (alias `/api/genres`) & `?seokey=bollywood&limit=500` — All 200 Genres, Moods & Curated Collections
- `GET /api/albums?lang=Tamil&page=0&pages=3` & `?seokey=aashiqui-2` — Unlimited Paginated Albums & Full Tracklists
- `GET /api/artists?lang=All&page=0&pages=3` & `?seokey=anirudh-ravichander` — Unlimited Paginated Artists & Profiles (Tracks, Albums, Playlists)
- `GET /api/playlists?lang=Tamil&category=top-charts&page=0&pages=3` & `?seokey=gaana-dj-tamil-top-50-2` — Unlimited Paginated Playlists & Full Tracklists
- `GET /api/music-labels?page=0&limit=200` & `?seokey=t-series` — 8,000+ Music Labels & Label Albums
- `GET /api/radio?category=popular` & `?seokey=love-hits-1` — Radio Stations (`popular`, `artist`, `mood`, `latest`) & Live Track Queues
- `GET /api/podcasts` & `?seokey=riyas-retro-season-1` — Podcast Directory & Show Details
- `GET /api/stream?seokey=tum-hi-ho&quality=high` — Full-Song Decrypted HLS `.m3u8` URL (`high` 128k / `medium` 64k / `auto`)
- `GET /api/song?seokey=tum-hi-ho` — Track Metadata & Decrypted Streams
- `GET /api/search?q=anirudh&page=0&pages=2` — Multi-Page Unified Search (Tracks, Albums, Playlists, Artists)
