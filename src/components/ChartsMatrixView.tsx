import { useEffect, useState } from 'react';
import { Play, RefreshCw, TrendingUp } from 'lucide-react';
import { ArtworkThumb } from './ArtworkThumb';
import { PlayableTrack } from './AudioPlayerBar';

const CHART_LANGUAGES = [
  'All',
  'Tamil',
  'Malayalam',
  'English',
  'Hindi',
  'Telugu',
  'Kannada',
  'Punjabi',
  'Bengali',
  'Marathi',
  'Gujarati',
  'Bhojpuri',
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

interface ChartsMatrixViewProps {
  onInspectDetail: (endpoint: 'albums' | 'playlists' | 'artists' | 'song', seokey: string) => void;
  onPlayTrack: (track: PlayableTrack, queue: PlayableTrack[]) => void;
}

export function ChartsMatrixView({ onInspectDetail, onPlayTrack }: ChartsMatrixViewProps) {
  const [lang, setLang] = useState('Tamil');
  const [country, setCountry] = useState('in');
  const [activeTab, setActiveTab] = useState<'songs' | 'albums' | 'playlists' | 'artists'>('songs');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [payload, setPayload] = useState<any>(null);

  const loadCharts = async (selectedLang: string, selectedCountry: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/charts?lang=${encodeURIComponent(selectedLang)}&country=${encodeURIComponent(selectedCountry)}&category=all`
      );
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Failed to fetch charts');
      }
      setPayload(json);
    } catch (err: any) {
      setError(err?.message || 'Unable to load Gaana charts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCharts(lang, country);
  }, [lang, country]);

  const songs = payload?.data?.songs || [];
  const albums = payload?.data?.albums || [];
  const playlists = payload?.data?.playlists || [];
  const artists = payload?.data?.artists || [];

  const activeRows =
    activeTab === 'songs'
      ? songs
      : activeTab === 'albums'
        ? albums
        : activeTab === 'playlists'
          ? playlists
          : artists;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Gaana Charts Explorer
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Live data synchronized from <span className="font-mono text-slate-800">gaana.com/charts</span> across all 16 languages.
              {payload?.duration?.startTime && (
                <span className="ml-2 text-slate-500 tabular-nums">
                  · Window {payload.duration.startTime} to {payload.duration.endTime}
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              aria-label="Chart language"
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              {CHART_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              aria-label="Chart country"
              className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              {COUNTRIES.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => loadCharts(lang, country)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
          {['All', 'Tamil', 'Malayalam', 'English', 'Hindi', 'Telugu', 'Kannada', 'Punjabi', 'Bengali'].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setLang(item)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                lang === item
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 pt-5 border-t border-slate-200">
          <div>
            <div className="text-xs text-slate-500">Charted Songs</div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {loading ? '—' : songs.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Charted Albums</div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {loading ? '—' : albums.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Charted Playlists</div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {loading ? '—' : playlists.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Charted Artists</div>
            <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
              {loading ? '—' : artists.length}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-3 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
          <div className="flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
            {(['songs', 'albums', 'playlists', 'artists'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === tab
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs text-slate-500 hidden sm:inline">
            GET /api/charts?lang={lang}&amp;country={country}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-3 px-6 w-16">Rank</th>
                <th className="py-3 px-4">Title</th>
                <th className="py-3 px-4">Details</th>
                <th className="py-3 px-4 text-right">Streams</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <tr key={idx}>
                    <td className="py-3.5 px-6"><div className="h-4 w-6 bg-slate-100 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-4 w-48 bg-slate-100 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-4 w-36 bg-slate-100 rounded animate-pulse" /></td>
                    <td className="py-3.5 px-4"><div className="h-4 w-16 bg-slate-100 rounded animate-pulse ml-auto" /></td>
                    <td className="py-3.5 px-6"><div className="h-4 w-16 bg-slate-100 rounded animate-pulse ml-auto" /></td>
                  </tr>
                ))
              ) : activeRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                    No chart entries returned for {lang} ({country.toUpperCase()}).
                  </td>
                </tr>
              ) : (
                activeRows.map((item: any, idx: number) => (
                  <tr key={item.id || idx} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-6 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      #{item.rank ?? idx + 1}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <ArtworkThumb src={item.artwork} alt={item.title} />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 truncate max-w-xs">
                            {item.title}
                          </div>
                          {item.seokey && (
                            <div className="font-mono text-xs text-slate-400 truncate max-w-xs">
                              {item.seokey}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-sm truncate">
                      {item.artists || item.subtitle || lang}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums">
                      {item.streams ? Number(item.streams).toLocaleString() : '—'}
                    </td>
                    <td className="py-3 px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {activeTab === 'songs' && item.seokey && (
                          <button
                            type="button"
                            onClick={() => onPlayTrack(item, songs)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Play className="w-3 h-3" />
                            Play
                          </button>
                        )}
                        {item.seokey ? (
                          <button
                            type="button"
                            onClick={() =>
                              onInspectDetail(
                                activeTab === 'songs'
                                  ? 'song'
                                  : activeTab === 'albums'
                                    ? 'albums'
                                    : activeTab === 'playlists'
                                      ? 'playlists'
                                      : 'artists',
                                item.seokey
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <TrendingUp className="w-3 h-3" />
                            Inspect
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
