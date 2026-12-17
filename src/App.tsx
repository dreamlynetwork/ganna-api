import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Check,
  Clock,
  Copy,
  Disc3,
  Download,
  ExternalLink,
  ListMusic,
  Mic2,
  Music2,
  Play,
  Radio,
  Search,
  Sparkles,
  TrendingUp,
  UserRound,
} from 'lucide-react';
import { ArtworkThumb } from './components/ArtworkThumb';
import { AudioPlayerBar, PlayableTrack } from './components/AudioPlayerBar';
import { ChartsMatrixView } from './components/ChartsMatrixView';
import { CodeStudioView } from './components/CodeStudioView';
import { EndpointDocsView } from './components/EndpointDocsView';
import { downloadCloudflareZip } from './utils/cloudflareBundle';

type TopView = 'explorer' | 'charts' | 'docs' | 'code';

type ModuleId =
  | 'new-songs'
  | 'old-songs'
  | 'charts'
  | 'moods-genres'
  | 'albums'
  | 'artists'
  | 'playlists'
  | 'music-labels'
  | 'radio'
  | 'podcasts'
  | 'search'
  | 'song';

interface SidebarModule {
  id: ModuleId;
  label: string;
  route: string;
  icon: typeof Music2;
}

const SIDEBAR_MODULES: SidebarModule[] = [
  { id: 'new-songs', label: 'New Releases', route: '/api/new-songs', icon: Music2 },
  { id: 'old-songs', label: 'Old Songs', route: '/api/old-songs', icon: Clock },
  { id: 'charts', label: 'Charts', route: '/api/charts', icon: TrendingUp },
  { id: 'playlists', label: 'Playlists', route: '/api/playlists', icon: ListMusic },
  { id: 'albums', label: 'Albums', route: '/api/albums', icon: Disc3 },
  { id: 'moods-genres', label: 'Genres & Moods', route: '/api/genres', icon: Sparkles },
  { id: 'music-labels', label: 'Music Labels', route: '/api/music-labels', icon: Building2 },
  { id: 'artists', label: 'Top Artists', route: '/api/artists', icon: UserRound },
  { id: 'radio', label: 'Radio', route: '/api/radio', icon: Radio },
  { id: 'podcasts', label: 'Podcasts', route: '/api/podcasts', icon: Mic2 },
  { id: 'search', label: 'Search & Song', route: '/api/search', icon: Search },
];

const LANGUAGES = [
  'All',
  'Hindi',
  'English',
  'Punjabi',
  'Telugu',
  'Tamil',
  'Bhojpuri',
  'Bengali',
  'Malayalam',
  'Kannada',
  'Marathi',
  'Gujarati',
  'Haryanvi',
  'Urdu',
  'Assamese',
  'Rajasthani',
  'Odia',
];

const COUNTRIES = [
  { key: 'in', label: 'India' },
  { key: 'global', label: 'Global' },
  { key: 'us', label: 'USA' },
  { key: 'gb', label: 'UK' },
  { key: 'au', label: 'Australia' },
  { key: 'ca', label: 'Canada' },
  { key: 'ae', label: 'UAE' },
];

export default function App() {
  const [topView, setTopView] = useState<TopView>('explorer');
  const [activeModule, setActiveModule] = useState<ModuleId>('new-songs');

  const [lang, setLang] = useState<string>('Tamil');
  const [country, setCountry] = useState<string>('in');
  const [chartCategory, setChartCategory] = useState<string>('all');
  const [playlistCategory, setPlaylistCategory] = useState<string>('top-charts');
  const [radioCategory, setRadioCategory] = useState<string>('popular');
  const [sortMode, setSortMode] = useState<'latest' | 'feed'>('latest');
  const [page, setPage] = useState<number>(0);
  const [seokey, setSeokey] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('anirudh');

  const [responseTab, setResponseTab] = useState<'visual' | 'json'>('visual');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [httpStatus, setHttpStatus] = useState<number | null>(null);
  const [payloadBytes, setPayloadBytes] = useState<number>(0);

  const [copiedCurl, setCopiedCurl] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  // Full Song Audio Player state
  const [activeTrack, setActiveTrack] = useState<PlayableTrack | null>(null);
  const [playerQueue, setPlayerQueue] = useState<PlayableTrack[]>([]);
  const [loadingStream, setLoadingStream] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [audioQuality, setAudioQuality] = useState<'high' | 'medium' | 'auto'>('high');

  const computedUrl = useMemo(() => {
    const params = new URLSearchParams();
    switch (activeModule) {
      case 'new-songs':
        params.set('lang', lang);
        params.set('country', country);
        params.set('sort', sortMode);
        params.set('page', String(page));
        params.set('pages', '1');
        return `/api/new-songs?${params.toString()}`;
      case 'old-songs':
        params.set('lang', lang === 'All' ? 'Hindi' : lang);
        params.set('page', String(page + 1));
        params.set('pages', '1');
        return `/api/old-songs?${params.toString()}`;
      case 'charts':
        params.set('lang', lang);
        params.set('country', country);
        params.set('category', chartCategory);
        return `/api/charts?${params.toString()}`;
      case 'moods-genres':
        if (seokey.trim()) {
          params.set('seokey', seokey.trim());
          params.set('limit', '500');
        }
        return `/api/moods-genres${params.toString() ? `?${params.toString()}` : ''}`;
      case 'albums':
        if (seokey.trim()) {
          params.set('seokey', seokey.trim());
        } else {
          params.set('lang', lang);
          params.set('country', country);
          params.set('sort', sortMode);
          params.set('page', String(page));
          params.set('pages', '1');
        }
        return `/api/albums?${params.toString()}`;
      case 'artists':
        if (seokey.trim()) {
          params.set('seokey', seokey.trim());
        } else {
          params.set('lang', lang);
          params.set('country', country);
          params.set('page', String(page));
          params.set('pages', '1');
        }
        return `/api/artists?${params.toString()}`;
      case 'playlists':
        if (seokey.trim()) {
          params.set('seokey', seokey.trim());
        } else {
          params.set('lang', lang);
          params.set('category', playlistCategory);
          params.set('page', String(page));
          params.set('pages', '1');
        }
        return `/api/playlists?${params.toString()}`;
      case 'music-labels':
        if (seokey.trim()) {
          params.set('seokey', seokey.trim());
        } else {
          params.set('page', String(page));
          params.set('limit', '200');
        }
        return `/api/music-labels?${params.toString()}`;
      case 'radio':
        if (seokey.trim()) {
          params.set('seokey', seokey.trim());
        } else {
          params.set('category', radioCategory);
          params.set('lang', lang);
        }
        return `/api/radio?${params.toString()}`;
      case 'podcasts':
        if (seokey.trim()) params.set('seokey', seokey.trim());
        return `/api/podcasts${params.toString() ? `?${params.toString()}` : ''}`;
      case 'song':
        params.set('seokey', seokey.trim() || 'tum-hi-ho');
        return `/api/song?${params.toString()}`;
      case 'search':
        params.set('q', searchQuery.trim() || 'anirudh');
        params.set('page', String(page));
        params.set('pages', '1');
        return `/api/search?${params.toString()}`;
    }
  }, [
    activeModule,
    lang,
    country,
    chartCategory,
    playlistCategory,
    radioCategory,
    sortMode,
    page,
    seokey,
    searchQuery,
  ]);

  const executeRequest = useCallback(async (urlToFetch: string) => {
    setLoading(true);
    setError(null);
    const start = performance.now();
    try {
      const res = await fetch(urlToFetch);
      const text = await res.text();
      const elapsed = Math.round(performance.now() - start);
      setLatencyMs(elapsed);
      setHttpStatus(res.status);
      setPayloadBytes(new TextEncoder().encode(text).length);

      const parsed = JSON.parse(text);
      if (!res.ok || parsed.ok === false) {
        throw new Error(parsed.error || `Request failed with HTTP ${res.status}`);
      }
      setData(parsed);
    } catch (err: any) {
      setError(err?.message || 'Unable to reach Gaana API endpoint');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (topView === 'explorer') {
      executeRequest(computedUrl);
    }
  }, [computedUrl, topView, executeRequest]);

  const handlePlayTrack = useCallback(
    async (track: PlayableTrack, queue: PlayableTrack[] = []) => {
      if (queue.length > 0) setPlayerQueue(queue);
      setStreamError(null);
      setActiveTrack(track);

      // If track already includes decrypted HLS URLs, play immediately
      if (track.streamUrl || track.streamUrls?.high || track.streamUrls?.medium) {
        return;
      }

      if (!track.seokey) {
        setStreamError('Track seokey unavailable for streaming');
        return;
      }

      setLoadingStream(true);
      try {
        const res = await fetch(
          `/api/stream?seokey=${encodeURIComponent(track.seokey)}&quality=${audioQuality}`
        );
        const json = await res.json();
        if (!res.ok || !json.ok || !json.streamUrl) {
          throw new Error(json.error || 'Full stream not available for this track');
        }
        const enriched: PlayableTrack = {
          ...track,
          ...json.track,
          streamUrl: json.streamUrl,
          streamUrls: json.streamUrls,
        };
        setActiveTrack(enriched);
        setPlayerQueue((prev) =>
          prev.map((item) => (item.seokey === enriched.seokey ? enriched : item))
        );
      } catch (err: any) {
        setStreamError(err?.message || 'Unable to load HLS stream');
      } finally {
        setLoadingStream(false);
      }
    },
    [audioQuality]
  );

  const handleSelectModule = (id: ModuleId) => {
    setActiveModule(id);
    setSeokey('');
    setPage(0);
  };

  const handleDrillDown = (
    targetModule:
      | 'albums'
      | 'playlists'
      | 'artists'
      | 'moods-genres'
      | 'music-labels'
      | 'radio'
      | 'podcasts'
      | 'song',
    targetSeokey: string
  ) => {
    setTopView('explorer');
    setActiveModule(targetModule);
    setSeokey(targetSeokey);
  };

  const handleTryFromDocs = (endpointId: string, sampleQuery: string) => {
    const parsedUrl = new URL(sampleQuery, window.location.origin);
    const mod = endpointId as ModuleId;
    setActiveModule(mod);
    if (parsedUrl.searchParams.get('lang')) setLang(parsedUrl.searchParams.get('lang')!);
    if (parsedUrl.searchParams.get('country')) setCountry(parsedUrl.searchParams.get('country')!);
    if (parsedUrl.searchParams.get('category')) {
      if (mod === 'charts') setChartCategory(parsedUrl.searchParams.get('category')!);
      if (mod === 'playlists') setPlaylistCategory(parsedUrl.searchParams.get('category')!);
      if (mod === 'radio') setRadioCategory(parsedUrl.searchParams.get('category')!);
    }
    setSeokey(parsedUrl.searchParams.get('seokey') || '');
    if (parsedUrl.searchParams.get('q')) setSearchQuery(parsedUrl.searchParams.get('q')!);
    setTopView('explorer');
  };

  const handleCopyCurl = async () => {
    const fullUrl = `${window.location.origin}${computedUrl}`;
    await navigator.clipboard.writeText(`curl -s "${fullUrl}"`);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 1600);
  };

  const handleCopyJson = async () => {
    if (!data) return;
    await navigator.clipboard.writeText(JSON.stringify(data, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 1600);
  };

  return (
    <div className={`min-h-screen flex flex-col bg-slate-50 text-slate-900 ${activeTrack ? 'pb-20' : ''}`}>
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#explorer"
            onClick={(e) => {
              e.preventDefault();
              setTopView('explorer');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Gaana Edge API
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            {(
              [
                ['explorer', 'Live Explorer'],
                ['charts', 'Charts Matrix'],
                ['docs', 'Endpoint Docs'],
                ['code', 'Cloudflare Code'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTopView(key)}
                className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  topView === key
                    ? 'border-rose-600 text-slate-900 font-semibold'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={downloadCloudflareZip}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download CF Bundle
            </button>
          </div>
        </div>

        {/* Mobile navigation strip */}
        <div className="md:hidden border-t border-slate-200 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium text-slate-600">
          {(
            [
              ['explorer', 'Live Explorer'],
              ['charts', 'Charts Matrix'],
              ['docs', 'Endpoint Docs'],
              ['code', 'Cloudflare Code'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTopView(key)}
              className={`py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                topView === key ? 'text-rose-700 font-semibold' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6">
        {topView === 'charts' && (
          <ChartsMatrixView
            onInspectDetail={(target, key) => handleDrillDown(target, key)}
            onPlayTrack={handlePlayTrack}
          />
        )}

        {topView === 'docs' && <EndpointDocsView onTryEndpoint={handleTryFromDocs} />}

        {topView === 'code' && <CodeStudioView />}

        {topView === 'explorer' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Sidebar */}
            <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  API Categories
                </h2>
              </div>
              <div className="p-2 space-y-0.5">
                {SIDEBAR_MODULES.map((mod) => {
                  const Icon = mod.icon;
                  const active = activeModule === mod.id || (mod.id === 'search' && activeModule === 'song');
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => handleSelectModule(mod.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer ${
                        active
                          ? 'bg-rose-50 text-rose-700 font-semibold'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{mod.label}</span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 shrink-0">
                        GET
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="px-4 py-3 border-t border-slate-200 bg-slate-50">
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                  Languages (All 16)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {LANGUAGES.filter((l) => l !== 'All').map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => {
                        setLang(l);
                        setPage(0);
                        if (
                          !['new-songs', 'old-songs', 'charts', 'playlists', 'albums', 'artists'].includes(
                            activeModule
                          )
                        ) {
                          setActiveModule('new-songs');
                        }
                        setSeokey('');
                      }}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md border text-left transition-colors cursor-pointer truncate ${
                        lang === l
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </aside>

            {/* Main Inspector Canvas */}
            <section className="lg:col-span-9 space-y-5 min-w-0">
              {/* Query Builder Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900">
                      {SIDEBAR_MODULES.find((m) => m.id === activeModule)?.label || 'Song Info'}
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Live endpoint with full-song HLS stream decryption backed by Cloudflare Workers &amp; Pages core
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyCurl}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {copiedCurl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCurl ? 'Copied cURL' : 'Copy cURL'}
                    </button>
                    <button
                      type="button"
                      onClick={() => executeRequest(computedUrl)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Send Request
                    </button>
                  </div>
                </div>

                {/* URL Bar */}
                <div className="flex items-center gap-2 px-3 py-2 bg-slate-950 rounded-lg border border-slate-800 font-mono text-xs text-slate-100 overflow-x-auto">
                  <span className="text-emerald-400 font-semibold shrink-0">GET</span>
                  <span className="text-slate-200 whitespace-nowrap">{computedUrl}</span>
                </div>

                {/* Parameter Controls */}
                <div className="flex flex-wrap items-center gap-3">
                  {['new-songs', 'old-songs', 'charts', 'albums', 'artists', 'playlists', 'radio'].includes(activeModule) && !seokey && (
                    <label className="flex items-center gap-2 text-xs text-slate-600">
                      <span>Language</span>
                      <select
                        value={lang}
                        onChange={(e) => {
                          setLang(e.target.value);
                          setPage(0);
                        }}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      >
                        {LANGUAGES.filter((l) => activeModule !== 'old-songs' || l !== 'All').map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {['new-songs', 'charts', 'albums', 'artists'].includes(activeModule) && !seokey && (
                    <label className="flex items-center gap-2 text-xs text-slate-600">
                      <span>Country</span>
                      <select
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      >
                        {COUNTRIES.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {activeModule === 'charts' && (
                    <label className="flex items-center gap-2 text-xs text-slate-600">
                      <span>Category</span>
                      <select
                        value={chartCategory}
                        onChange={(e) => setChartCategory(e.target.value)}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      >
                        {['all', 'songs', 'albums', 'playlists', 'artists'].map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {activeModule === 'playlists' && !seokey && (
                    <label className="flex items-center gap-2 text-xs text-slate-600">
                      <span>Feed</span>
                      <select
                        value={playlistCategory}
                        onChange={(e) => setPlaylistCategory(e.target.value)}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      >
                        {[
                          ['top-charts', 'Top Charts'],
                          ['top-playlists', 'Top Playlists'],
                          ['just-arrived', 'Just Arrived'],
                          ['retro', 'Retro'],
                          ['indie', 'Indie'],
                        ].map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {activeModule === 'radio' && !seokey && (
                    <label className="flex items-center gap-2 text-xs text-slate-600">
                      <span>Stations</span>
                      <select
                        value={radioCategory}
                        onChange={(e) => setRadioCategory(e.target.value)}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      >
                        {['popular', 'artist', 'mood', 'latest'].map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}

                  {['new-songs', 'albums'].includes(activeModule) && !seokey && (
                    <label className="flex items-center gap-2 text-xs text-slate-600">
                      <span>Sort</span>
                      <select
                        value={sortMode}
                        onChange={(e) => setSortMode(e.target.value as 'latest' | 'feed')}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      >
                        <option value="latest">Newest Release Date</option>
                        <option value="feed">Default Feed Order</option>
                      </select>
                    </label>
                  )}

                  {['new-songs', 'old-songs', 'albums', 'artists', 'playlists', 'music-labels', 'search'].includes(activeModule) && !seokey && (
                    <div className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                      <span>Batch</span>
                      <button
                        type="button"
                        disabled={page <= 0}
                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                        className="px-2 py-1 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                      >
                        Prev
                      </button>
                      <span className="font-mono text-xs text-slate-800 px-1.5 tabular-nums">
                        #{page + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPage((p) => p + 1)}
                        className="px-2 py-1 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  )}

                  {activeModule === 'search' ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        executeRequest(computedUrl);
                      }}
                      className="flex items-center gap-2 flex-1 min-w-[220px]"
                    >
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setPage(0);
                        }}
                        placeholder="Search songs, albums, artists, playlists..."
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                    </form>
                  ) : (
                    ['moods-genres', 'albums', 'artists', 'playlists', 'music-labels', 'radio', 'podcasts', 'song'].includes(activeModule) && (
                      <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                        <input
                          type="text"
                          value={seokey}
                          onChange={(e) => setSeokey(e.target.value)}
                          placeholder="Optional seokey slug (click any card below to inspect)"
                          className="w-full px-3 py-1.5 font-mono text-xs bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                        />
                        {seokey && (
                          <button
                            type="button"
                            onClick={() => setSeokey('')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <ArrowLeft className="w-3 h-3" />
                            Back to list
                          </button>
                        )}
                      </div>
                    )
                  )}
                </div>
              </div>

              {/* Response Container */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setResponseTab('visual')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        responseTab === 'visual'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Visual Data
                    </button>
                    <button
                      type="button"
                      onClick={() => setResponseTab('json')}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        responseTab === 'json'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Raw JSON
                    </button>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-500 font-mono tabular-nums">
                    {httpStatus !== null && (
                      <span className={httpStatus < 400 ? 'text-emerald-700 font-medium' : 'text-rose-700 font-medium'}>
                        HTTP {httpStatus}
                      </span>
                    )}
                    {latencyMs !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{latencyMs} ms</span>
                      </>
                    )}
                    {payloadBytes > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{(payloadBytes / 1024).toFixed(1)} KB</span>
                      </>
                    )}
                    {data && (
                      <button
                        type="button"
                        onClick={handleCopyJson}
                        className="ml-2 inline-flex items-center gap-1 px-2.5 py-1 text-xs font-sans font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer"
                      >
                        {copiedJson ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        {copiedJson ? 'Copied' : 'Copy JSON'}
                      </button>
                    )}
                  </div>
                </div>

                {error && (
                  <div className="p-6 text-sm text-rose-700 bg-rose-50 border-b border-rose-200">
                    {error}
                  </div>
                )}

                {loading ? (
                  <div className="p-6 space-y-3">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <div key={idx} className="h-11 bg-slate-100 rounded-lg animate-pulse" />
                    ))}
                  </div>
                ) : !data ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    Run a request to inspect live Gaana API output.
                  </div>
                ) : responseTab === 'json' ? (
                  <pre className="p-5 bg-slate-950 text-slate-100 font-mono text-xs leading-relaxed overflow-auto max-h-[680px]">
                    {JSON.stringify(data, null, 2)}
                  </pre>
                ) : (
                  <VisualDataRenderer
                    module={activeModule}
                    data={data}
                    activeTrackSeokey={activeTrack?.seokey}
                    onDrillDown={handleDrillDown}
                    onPlayTrack={handlePlayTrack}
                  />
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      <AudioPlayerBar
        track={activeTrack}
        queue={playerQueue}
        loadingStream={loadingStream}
        streamError={streamError}
        quality={audioQuality}
        onQualityChange={setAudioQuality}
        onSelectTrack={(nextTrack) => handlePlayTrack(nextTrack, playerQueue)}
        onClose={() => {
          setActiveTrack(null);
          setStreamError(null);
        }}
      />
    </div>
  );
}

interface VisualDataRendererProps {
  module: ModuleId;
  data: any;
  activeTrackSeokey?: string;
  onDrillDown: (
    target:
      | 'albums'
      | 'playlists'
      | 'artists'
      | 'moods-genres'
      | 'music-labels'
      | 'radio'
      | 'podcasts'
      | 'song',
    seokey: string
  ) => void;
  onPlayTrack: (track: PlayableTrack, queue: PlayableTrack[]) => void;
}

function VisualDataRenderer({
  module,
  data,
  activeTrackSeokey,
  onDrillDown,
  onPlayTrack,
}: VisualDataRendererProps) {
  const tracks: PlayableTrack[] | null =
    data.songs ||
    data.tracks ||
    data.topTracks ||
    data.recommendedTracks ||
    data.episodes ||
    data.data?.songs ||
    data.results?.tracks ||
    null;

  const detailHeader =
    data.album ||
    data.playlist ||
    data.artist ||
    data.label ||
    data.station ||
    data.podcast ||
    data.track ||
    null;

  return (
    <div className="divide-y divide-slate-200">
      {detailHeader && (
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/60">
          <div className="flex items-center gap-4 min-w-0">
            <ArtworkThumb
              src={detailHeader.artwork}
              alt={detailHeader.title || detailHeader.name}
              className="w-16 h-16 rounded-lg"
            />
            <div className="min-w-0">
              <div className="text-base font-bold text-slate-900 truncate">
                {detailHeader.title || detailHeader.name}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                {detailHeader.language && <span>{detailHeader.language}</span>}
                {(detailHeader.releaseDate || data.rawMeta?.releaseDate) && (
                  <>
                    {detailHeader.language && <span aria-hidden="true">·</span>}
                    <span className="font-mono tabular-nums text-slate-700">
                      Released {detailHeader.releaseDate || data.rawMeta?.releaseDate}
                    </span>
                  </>
                )}
                {detailHeader.trackCount !== undefined && (
                  <>
                    {(detailHeader.language || detailHeader.releaseDate || data.rawMeta?.releaseDate) && (
                      <span aria-hidden="true">·</span>
                    )}
                    <span className="tabular-nums">{detailHeader.trackCount} tracks</span>
                  </>
                )}
                {detailHeader.songsCount !== undefined && (
                  <>
                    <span className="tabular-nums">{detailHeader.songsCount.toLocaleString()} songs</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{detailHeader.albumsCount?.toLocaleString() || 0} albums</span>
                  </>
                )}
                {detailHeader.artists && <span>{detailHeader.artists}</span>}
                {detailHeader.description && (
                  <span className="truncate max-w-md">{detailHeader.description}</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {detailHeader.seokey && data.track && (
              <button
                type="button"
                onClick={() => onPlayTrack(data.track, [data.track])}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md whitespace-nowrap cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Play Full Song
              </button>
            )}
            {detailHeader.gaanaUrl && (
              <a
                href={detailHeader.gaanaUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap"
              >
                Open on Gaana
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Playlist source info for New Songs */}
      {module === 'new-songs' && data.playlistSource && (
        <div className="px-5 py-3 bg-slate-50/50 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
          <span>
            Curated feed: <strong className="text-slate-900">{data.playlistSource.title}</strong> · {data.count} tracks
          </span>
          <button
            type="button"
            onClick={() => onDrillDown('playlists', data.playlistSource.seokey)}
            className="font-mono text-rose-700 hover:underline cursor-pointer"
          >
            Inspect playlist ({data.playlistSource.seokey})
          </button>
        </div>
      )}

      {/* Tracks Table */}
      {Array.isArray(tracks) && tracks.length > 0 && (
        <div>
          <div className="px-5 py-3 bg-slate-50/40 border-b border-slate-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">
              Tracks ({tracks.length})
            </span>
            <button
              type="button"
              onClick={() => onPlayTrack(tracks[0], tracks)}
              className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors cursor-pointer"
            >
              <Play className="w-3 h-3" />
              Play All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 px-5 w-12">#</th>
                  <th className="py-2.5 px-3">Track</th>
                  <th className="py-2.5 px-3">Album</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Release Date</th>
                  <th className="py-2.5 px-3 text-right">Duration</th>
                  <th className="py-2.5 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {tracks.map((t: any, idx: number) => {
                  const isCurrent = activeTrackSeokey && activeTrackSeokey === t.seokey;
                  return (
                    <tr
                      key={`${t.id}-${idx}`}
                      className={`transition-colors ${
                        isCurrent ? 'bg-rose-50/60' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-2.5 px-5 font-mono text-xs text-slate-500 tabular-nums">
                        {t.rank ?? idx + 1}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <ArtworkThumb src={t.artwork} alt={t.title} />
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 truncate max-w-xs">
                              {t.title}
                            </div>
                            <div className="text-xs text-slate-500 truncate max-w-xs">
                              {t.artists}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 max-w-[200px] truncate">
                        {t.albumSeokey ? (
                          <button
                            type="button"
                            onClick={() => onDrillDown('albums', t.albumSeokey)}
                            className="hover:text-rose-700 hover:underline text-left truncate cursor-pointer"
                          >
                            {t.album || t.albumSeokey}
                          </button>
                        ) : (
                          t.album || '—'
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {t.releaseDate || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {t.duration || (t.streams ? `${Number(t.streams).toLocaleString()} plays` : '—')}
                      </td>
                      <td className="py-2.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {t.seokey && (
                            <button
                              type="button"
                              onClick={() => onPlayTrack(t, tracks)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors cursor-pointer"
                            >
                              <Play className="w-3 h-3" />
                              {isCurrent ? 'Playing' : 'Play'}
                            </button>
                          )}
                          {t.seokey && (
                            <button
                              type="button"
                              onClick={() => onDrillDown('song', t.seokey)}
                              className="text-xs font-medium text-slate-600 hover:text-rose-700 hover:underline cursor-pointer"
                            >
                              Info
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Collection Grids */}
      <CollectionSection
        title="Albums"
        items={data.albums || data.newAlbums || data.data?.albums || data.results?.albums}
        onSelect={(item) => item.seokey && onDrillDown('albums', item.seokey)}
      />
      <CollectionSection
        title="Similar Albums"
        items={data.similarAlbums}
        onSelect={(item) => item.seokey && onDrillDown('albums', item.seokey)}
      />
      <CollectionSection
        title="Playlists"
        items={data.playlists || data.data?.playlists || data.results?.playlists}
        onSelect={(item) => item.seokey && onDrillDown('playlists', item.seokey)}
      />
      <CollectionSection
        title="Music Labels"
        items={data.labels}
        onSelect={(item) => item.seokey && onDrillDown('music-labels', item.seokey)}
      />
      <CollectionSection
        title="Charted Artists"
        items={data.chartedArtists || data.data?.artists || data.results?.artists}
        onSelect={(item) => item.seokey && onDrillDown('artists', item.seokey)}
      />
      <CollectionSection
        title="Global Top Artists"
        items={data.globalArtists}
        onSelect={(item) => item.seokey && onDrillDown('artists', item.seokey)}
      />
      <CollectionSection
        title="Similar Artists"
        items={data.similarArtists}
        onSelect={(item) => item.seokey && onDrillDown('artists', item.seokey)}
      />
      <CollectionSection
        title="Featured Moods"
        items={data.moodsAndGenres}
        onSelect={(item) => item.seokey && onDrillDown('moods-genres', item.seokey)}
      />
      <CollectionSection
        title="All Genres"
        items={data.genres}
        onSelect={(item) => item.seokey && onDrillDown('moods-genres', item.seokey)}
      />
      {Array.isArray(data.curatedSections) &&
        data.curatedSections.map((sec: any) => (
          <CollectionSection
            key={sec.name}
            title={sec.name}
            items={sec.items}
            onSelect={(item) => item.seokey && onDrillDown('playlists', item.seokey)}
          />
        ))}
      <CollectionSection
        title="Radio Stations"
        items={data.stations}
        onSelect={(item) => item.seokey && onDrillDown('radio', item.seokey)}
      />
      {Array.isArray(data.sections) &&
        data.sections.map((sec: any) => (
          <CollectionSection
            key={sec.title}
            title={sec.title}
            items={sec.items}
            onSelect={(item) => item.seokey && onDrillDown('podcasts', item.seokey)}
          />
        ))}
    </div>
  );
}

function CollectionSection({
  title,
  items,
  onSelect,
}: {
  title: string;
  items?: any[];
  onSelect: (item: any) => void;
}) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <div className="p-5">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
        {title} ({items.length})
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {items.map((item, idx) => (
          <button
            key={`${item.id}-${idx}`}
            type="button"
            onClick={() => onSelect(item)}
            className="flex items-center gap-3 p-3 text-left bg-white border border-slate-200 rounded-lg hover:border-rose-300 hover:bg-rose-50/30 transition-colors cursor-pointer min-w-0"
          >
            <ArtworkThumb src={item.artwork} alt={item.title} className="w-12 h-12 rounded-md" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 truncate">
                {item.title}
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 truncate">
                {item.rank !== undefined && (
                  <span className="font-mono text-slate-700 tabular-nums">#{item.rank}</span>
                )}
                {item.releaseDate && (
                  <>
                    {item.rank !== undefined && <span aria-hidden="true">·</span>}
                    <span className="font-mono text-slate-700 tabular-nums shrink-0">{item.releaseDate}</span>
                  </>
                )}
                {(item.rank !== undefined || item.releaseDate) && (item.subtitle || item.language) && (
                  <span aria-hidden="true">·</span>
                )}
                <span className="truncate">{item.subtitle || item.language || item.seokey}</span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
