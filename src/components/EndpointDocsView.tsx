import { ArrowUpRight } from 'lucide-react';

export interface EndpointSpec {
  id: string;
  route: string;
  category: string;
  params: string;
  description: string;
  sampleQuery: string;
}

export const ENDPOINT_SPECS: EndpointSpec[] = [
  {
    id: 'new-songs',
    route: '/api/new-songs',
    category: 'New Releases & Songs',
    params: 'lang (All 16 Gaana languages), country, sort (latest | feed), page (0+), pages (1-15)',
    description: 'Fetches gaana.com/newrelease/ albums and full curated song feeds with releaseDate metadata and decrypted HLS stream URLs.',
    sampleQuery: '/api/new-songs?lang=Tamil&country=in&sort=latest&page=0&pages=1',
  },
  {
    id: 'old-songs',
    route: '/api/old-songs',
    category: 'Old Songs',
    params: 'lang (Tamil | Hindi | Malayalam | Telugu | Kannada | ...), page (1+), pages (1-10)',
    description: 'Fetches classic & retro tracks from gaana.com/old-songs/ across languages with multi-page batching.',
    sampleQuery: '/api/old-songs?lang=Tamil&page=1&pages=1',
  },
  {
    id: 'charts',
    route: '/api/charts',
    category: 'Charts',
    params: 'lang, country, category (all | songs | albums | playlists | artists)',
    description: 'Fetches live ranked songs, albums, playlists, top movers, and artists from gaana.com/charts.',
    sampleQuery: '/api/charts?lang=Tamil&country=in&category=all',
  },
  {
    id: 'playlists',
    route: '/api/playlists',
    category: 'Playlists',
    params: 'lang, category (top-charts | top-playlists | just-arrived | retro | indie), page (0+), pages (1-15), seokey',
    description: 'Discovers unlimited gaana.com/playlist/ feeds across pages or expands full playlist tracks with HLS streams.',
    sampleQuery: '/api/playlists?lang=Tamil&category=top-charts&page=0&pages=1',
  },
  {
    id: 'albums',
    route: '/api/albums',
    category: 'Albums',
    params: 'lang, country, sort (latest | feed), page (0+), pages (1-15), seokey (optional for full album tracklist)',
    description: 'Lists unlimited gaana.com/album releases with releaseDate sorting or returns full album tracklisting with HLS streams.',
    sampleQuery: '/api/albums?lang=Tamil&sort=latest&page=0&pages=1',
  },
  {
    id: 'moods-genres',
    route: '/api/genres',
    category: 'Genres & Moods',
    params: 'seokey (optional), limit (default 500)',
    description: 'Lists all 200 gaana.com/genre categories, moods, and curated collections or full genre tracklists.',
    sampleQuery: '/api/moods-genres',
  },
  {
    id: 'music-labels',
    route: '/api/music-labels',
    category: 'Music Labels',
    params: 'page (0+), limit (1-500, default 200), seokey (optional e.g. t-series)',
    description: 'Lists 8,000+ music labels from gaana.com/music-label with pagination or fetches albums under a specific label.',
    sampleQuery: '/api/music-labels?page=0&limit=200',
  },
  {
    id: 'artists',
    route: '/api/artists',
    category: 'Top Artists',
    params: 'lang, country, page (0+), pages (1-15), seokey (optional for artist profile, songs, albums, playlists)',
    description: 'Returns charted and unlimited paginated global artists plus artist profile, tracks, albums, and playlists.',
    sampleQuery: '/api/artists?lang=Tamil&page=0&pages=3',
  },
  {
    id: 'stream',
    route: '/api/stream',
    category: 'Full Song Stream',
    params: 'seokey (required), quality (high | medium | auto)',
    description: 'Decrypts Gaana AES-128-CBC stream payloads into playable full-length 128k/64k/auto HLS (.m3u8) URLs.',
    sampleQuery: '/api/stream?seokey=tum-hi-ho&quality=high',
  },
  {
    id: 'radio',
    route: '/api/radio',
    category: 'Radio',
    params: 'category (popular | artist | mood | latest), lang, limit, seokey (optional)',
    description: 'Lists live Gaana Radio stations (/home/gaana-radio/popular & /latest) by language or retrieves station details.',
    sampleQuery: '/api/radio?category=latest&lang=Tamil',
  },
  {
    id: 'podcasts',
    route: '/api/podcasts',
    category: 'Podcasts',
    params: 'seokey (optional for podcast episodes)',
    description: 'Parses Gaana Podcast Originals, News, Personalities, and Global shows, plus episodes.',
    sampleQuery: '/api/podcasts',
  },
  {
    id: 'song',
    route: '/api/recommendations/suggested-songs',
    category: 'Suggested & Recommended',
    params: 'trackIds | id | seokey, type (default 1); also /api/recommendations/tracks & /api/recommendations/similar-albums',
    description: 'Fetches rec.gaana.com suggested songs, recommended tracks, and similar albums with automatic fallbacks.',
    sampleQuery: '/api/song?seokey=the-wedding-song-tamil',
  },
  {
    id: 'search',
    route: '/api/search',
    category: 'Search',
    params: 'q (search query), page (0+), pages (1-10)',
    description: 'Multi-page unified search returning matched tracks, albums, playlists, and artists.',
    sampleQuery: '/api/search?q=anirudh&page=0&pages=1',
  },
];

interface EndpointDocsViewProps {
  onTryEndpoint: (endpointId: string, sampleUrl: string) => void;
}

export function EndpointDocsView({ onTryEndpoint }: EndpointDocsViewProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-6 py-5 border-b border-slate-200">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          REST Endpoint Reference
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          All endpoints work identically under <span className="font-mono text-slate-800">/api/*</span> on Cloudflare Workers, Cloudflare Pages Functions, and this live preview server.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <th className="py-3 px-6">Category</th>
              <th className="py-3 px-4">Endpoint</th>
              <th className="py-3 px-4">Query Parameters</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-6 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {ENDPOINT_SPECS.map((spec) => (
              <tr key={spec.id} className="hover:bg-slate-50/80 transition-colors">
                <td className="py-3.5 px-6 font-medium text-slate-900 whitespace-nowrap">
                  {spec.category}
                </td>
                <td className="py-3.5 px-4 font-mono text-xs text-rose-700 whitespace-nowrap">
                  GET {spec.route}
                </td>
                <td className="py-3.5 px-4 font-mono text-xs text-slate-600 max-w-xs">
                  {spec.params}
                </td>
                <td className="py-3.5 px-4 text-slate-600 max-w-md">
                  {spec.description}
                </td>
                <td className="py-3.5 px-6 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onTryEndpoint(spec.id === 'stream' ? 'song' : spec.id, spec.sampleQuery)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:border-rose-300 hover:text-rose-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Test Live
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
