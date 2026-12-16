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
    id: 'charts',
    route: '/api/charts',
    category: 'Charts',
    params: 'lang, country, category (all | songs | albums | playlists | artists)',
    description: 'Fetches live ranked songs, albums, playlists, top movers, and artists from gaana.com/charts.',
    sampleQuery: '/api/charts?lang=Tamil&country=in&category=all',
  },
  {
    id: 'new-songs',
    route: '/api/new-songs',
    category: 'New Songs',
    params: 'lang (Tamil | Malayalam | English | Hindi | Telugu | Kannada), country',
    description: 'Combines language-specific charts and fresh curated Top-50 playlists for latest tracks.',
    sampleQuery: '/api/new-songs?lang=Malayalam&country=in',
  },
  {
    id: 'moods-genres',
    route: '/api/moods-genres',
    category: 'Moods & Genres',
    params: 'seokey (optional), limit (1-100)',
    description: 'Lists moods, occasions, and genre collections, or returns tracks for a specific genre/mood seokey.',
    sampleQuery: '/api/moods-genres',
  },
  {
    id: 'albums',
    route: '/api/albums',
    category: 'Albums',
    params: 'lang, country, seokey (optional for full album tracklist)',
    description: 'Lists charted/new albums by language or returns full album metadata and tracklisting.',
    sampleQuery: '/api/albums?seokey=aashiqui-2',
  },
  {
    id: 'artists',
    route: '/api/artists',
    category: 'Top Artists',
    params: 'lang, country, page (0-25), seokey (optional for artist profile)',
    description: 'Returns charted and global top artists, or full artist bio stats and top tracks.',
    sampleQuery: '/api/artists?lang=Tamil&page=0',
  },
  {
    id: 'playlists',
    route: '/api/playlists',
    category: 'Playlists',
    params: 'lang, category (top-charts | top-playlists | just-arrived | retro | indie), seokey',
    description: 'Discovers editorial playlists across categories or expands complete playlist tracks.',
    sampleQuery: '/api/playlists?lang=Tamil&category=top-charts',
  },
  {
    id: 'radio',
    route: '/api/radio',
    category: 'Radio',
    params: 'category (popular | artist | mood | latest), seokey (optional live queue)',
    description: 'Lists live Gaana Radio stations or retrieves the active track stream queue for a station.',
    sampleQuery: '/api/radio?category=popular',
  },
  {
    id: 'podcasts',
    route: '/api/podcasts',
    category: 'Podcasts',
    params: 'seokey (optional for podcast episodes)',
    description: 'Parses Gaana Podcast Originals, News, Personalities, and Global shows, plus show details.',
    sampleQuery: '/api/podcasts',
  },
  {
    id: 'search',
    route: '/api/search',
    category: 'Search',
    params: 'q (search query), page',
    description: 'Unified search returning matched tracks, albums, playlists, and artists.',
    sampleQuery: '/api/search?q=anirudh&page=0',
  },
  {
    id: 'song',
    route: '/api/song',
    category: 'Song Info',
    params: 'seokey (required)',
    description: 'Retrieves detailed track metadata, album links, artwork, and popularity figures.',
    sampleQuery: '/api/song?seokey=tum-hi-ho',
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
                    onClick={() => onTryEndpoint(spec.id, spec.sampleQuery)}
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
