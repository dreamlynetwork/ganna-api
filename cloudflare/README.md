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
