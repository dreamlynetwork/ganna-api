/**
 * Universal Gaana Music API Engine
 * Zero Node-only dependencies — runs identically on:
 *   - Cloudflare Workers
 *   - Cloudflare Pages Functions
 *   - Node.js / Express (AI Studio Preview & Production)
 */

export const SUPPORTED_LANGUAGES = [
  'Tamil',
  'Malayalam',
  'English',
  'Hindi',
  'Telugu',
  'Kannada',
  'Punjabi',
  'Bengali',
  'All',
] as const;

export const SUPPORTED_COUNTRIES = [
  { key: 'in', label: 'India' },
  { key: 'global', label: 'Global' },
  { key: 'us', label: 'USA' },
  { key: 'gb', label: 'UK' },
  { key: 'au', label: 'Australia' },
  { key: 'ca', label: 'Canada' },
  { key: 'ae', label: 'UAE' },
] as const;

const LANGUAGE_PLAYLIST_SEOKEYS: Record<string, string[]> = {
  Tamil: ['gaana-dj-tamil-top-50-2', 'gaana-dj-tamil-top-50-2026', 'gaana-dj-ultimate-party-anthems-tamil'],
  Malayalam: ['gaana-dj-malayalam-top-50-2026', 'gaana-dj-malayalam-indie-top-20', 'gaana-dj-malayalam-romance-top-50-2026'],
  English: ['gaana-dj-english-top-50', 'gaana-dj-smashin-100', 'gaana-dj-international-top-50'],
  Hindi: ['gaana-dj-new-releases-hot-50-hindi', 'gaana-dj-hindi-top-50-1', 'gaana-dj-latest-new-releases'],
  Telugu: ['gaana-dj-telugu-top-50-1', 'gaana-dj-telugu-romance-top-50'],
  Kannada: ['gaana-dj-kannada-romance-top-50', 'gaana-dj-sanjith-hegde-top-30'],
  Punjabi: ['gaana-dj-new-release-hot-20-punjabi', 'gaana-dj-punjabi-latest-hits'],
  Bengali: ['gaana-dj-bengali-top-50'],
  All: ['gaana-dj-hindi-top-50-1', 'gaana-dj-tamil-top-50-2', 'gaana-dj-english-top-50'],
};

const ALLOWED_UPSTREAM_HOSTS = new Set([
  'gaana.com',
  'apiv2.gaana.com',
  'charts.gaana.com',
]);

const GAANA_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  Referer: 'https://gaana.com/',
};

export interface GaanaTrack {
  id: string;
  seokey: string;
  title: string;
  artists: string;
  album?: string;
  albumSeokey?: string;
  durationSec?: number;
  duration?: string;
  language?: string;
  artwork: string;
  rank?: number;
  rankDelta?: number;
  streams?: number;
  gaanaUrl: string;
}

export interface GaanaCollection {
  id: string;
  seokey: string;
  title: string;
  subtitle?: string;
  language?: string;
  artwork: string;
  type: 'album' | 'playlist' | 'artist' | 'radio' | 'podcast' | 'mood';
  rank?: number;
  rankDelta?: number;
  streams?: number;
  trackCount?: number;
  gaanaUrl: string;
}

export function sanitizeSeokey(input: string | null | undefined): string {
  if (!input) return '';
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\-_]/g, '')
    .slice(0, 140);
}

export function normalizeLanguage(input: string | null | undefined): string {
  if (!input) return 'All';
  const cleaned = input.trim().toLowerCase();
  const match = SUPPORTED_LANGUAGES.find((l) => l.toLowerCase() === cleaned);
  return match || 'All';
}

export function normalizeCountry(input: string | null | undefined): string {
  if (!input) return 'in';
  const cleaned = input.trim().toLowerCase();
  const match = SUPPORTED_COUNTRIES.find((c) => c.key === cleaned);
  return match ? match.key : 'in';
}

export function formatDuration(secondsInput: string | number | undefined): string {
  const total = Number(secondsInput || 0);
  if (!Number.isFinite(total) || total <= 0) return '0:00';
  const mins = Math.floor(total / 60);
  const secs = Math.floor(total % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function fixArtworkUrl(url: string | undefined | null): string {
  if (!url) return '';
  let clean = url.trim();
  if (clean.startsWith('//')) clean = `https:${clean}`;
  if (clean.startsWith('http://')) clean = clean.replace('http://', 'https://');
  if (clean.startsWith('/')) clean = `https://a10.gaanacdn.com${clean}`;
  return clean;
}

async function safeFetch(
  targetUrl: string,
  init: RequestInit = {}
): Promise<Response> {
  const parsed = new URL(targetUrl);
  if (parsed.protocol !== 'https:' || !ALLOWED_UPSTREAM_HOSTS.has(parsed.hostname)) {
    throw new Error(`Blocked upstream host: ${parsed.hostname}`);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);

  const method = (init.method || 'GET').toUpperCase();
  const headers: Record<string, string> = {
    ...GAANA_HEADERS,
    ...(method === 'POST'
      ? {
          Origin: 'https://gaana.com',
          'Content-Type': 'application/x-www-form-urlencoded',
        }
      : {}),
    ...((init.headers as Record<string, string>) || {}),
  };

  try {
    return await fetch(targetUrl, {
      ...init,
      ...(method === 'POST' && init.body === undefined ? { body: '' } : {}),
      headers,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJson<T = any>(
  targetUrl: string,
  method: 'GET' | 'POST' = 'GET'
): Promise<T> {
  const res = await safeFetch(targetUrl, { method });
  if (!res.ok) {
    throw new Error(`Gaana upstream error ${res.status} for ${targetUrl}`);
  }
  const text = await res.text();
  if (!text || text === 'OK') {
    return {} as T;
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    return {} as T;
  }
}

async function fetchSsrState(pagePath: string): Promise<any> {
  const cleanPath = pagePath.startsWith('/') ? pagePath : `/${pagePath}`;
  const res = await safeFetch(`https://gaana.com${cleanPath}`, {
    method: 'GET',
    headers: {
      'User-Agent': GAANA_HEADERS['User-Agent'],
      Accept: 'text/html,application/xhtml+xml',
    },
  });
  if (!res.ok) {
    throw new Error(`Gaana page error ${res.status} for ${cleanPath}`);
  }
  const html = await res.text();
  const scriptRegex = /<script[^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = scriptRegex.exec(html)) !== null) {
    const body = match[1].trim();
    if (body.startsWith('{"global":')) {
      try {
        return JSON.parse(body);
      } catch {
        return null;
      }
    }
  }
  return null;
}

function mapRawTrack(t: any, idx?: number): GaanaTrack {
  const seokey = t.seokey || t.seo || '';
  const artistNames = Array.isArray(t.artist)
    ? t.artist.map((a: any) => a?.name).filter(Boolean).join(', ')
    : t.subText || t.artist_name || 'Unknown Artist';
  const durationSec = Number(t.duration || 0) || undefined;
  return {
    id: String(t.track_id || t.id || idx || ''),
    seokey,
    title: t.track_title || t.title || t.name || 'Untitled Track',
    artists: artistNames,
    album: t.album_title || t.album || undefined,
    albumSeokey: t.albumseokey || undefined,
    durationSec,
    duration: durationSec ? formatDuration(durationSec) : undefined,
    language: t.language || undefined,
    artwork: fixArtworkUrl(t.artwork_large || t.atw || t.artwork),
    rank: t.rank !== undefined ? Number(t.rank) : undefined,
    rankDelta: t.rDelta !== undefined ? Number(t.rDelta) : undefined,
    streams: t.streams !== undefined ? Number(t.streams) : undefined,
    gaanaUrl: seokey ? `https://gaana.com/song/${seokey}` : 'https://gaana.com/songs',
  };
}

function mapRawCollection(
  item: any,
  type: GaanaCollection['type']
): GaanaCollection {
  const seokey = item.seokey || item.seo || '';
  const pathPrefix =
    type === 'album'
      ? 'album'
      : type === 'playlist'
        ? 'playlist'
        : type === 'artist'
          ? 'artist'
          : type === 'radio'
            ? 'radio'
            : type === 'podcast'
              ? 'podcast'
              : 'genre';

  return {
    id: String(item.entity_id || item.artist_id || item.album_id || item.playlist_id || item.id || seokey),
    seokey,
    title: item.name || item.title || 'Untitled',
    subtitle: item.subText || item.description || item.entity_info?.find((e: any) => e.key === 'artists')?.value?.[0]?.name || undefined,
    language: item.language || undefined,
    artwork: fixArtworkUrl(item.atw || item.artwork || item.artwork_large),
    type,
    rank: item.rank !== undefined ? Number(item.rank) : undefined,
    rankDelta: item.rDelta !== undefined ? Number(item.rDelta) : undefined,
    streams: item.streams !== undefined ? Number(item.streams) : undefined,
    trackCount: item.favorite_count !== undefined && type === 'playlist' ? undefined : Number(item.trackcount || 0) || undefined,
    gaanaUrl: seokey ? `https://gaana.com/${pathPrefix}/${seokey}` : `https://gaana.com/${pathPrefix}`,
  };
}

/**
 * 1. Charts API (https://gaana.com/charts)
 */
export async function getCharts(options: {
  lang?: string;
  country?: string;
  category?: string;
} = {}) {
  const lang = normalizeLanguage(options.lang || 'All');
  const country = normalizeCountry(options.country || 'in');
  const category = (options.category || 'all').toLowerCase();

  let data: any = {};
  try {
    data = await fetchJson<any>(
      `https://charts.gaana.com/v1/charts/homepage/?lang=${encodeURIComponent(lang)}&c=${encodeURIComponent(country)}`
    );
  } catch {
    data = {};
  }

  if (!data?.response?.weekly_data) {
    const ssr = await fetchSsrState('/charts');
    data = ssr?.chartsReducer?.homepageData || {};
  }

  const resp = data?.response || {};
  const weekly = resp.weekly_data || {};

  const songs: GaanaTrack[] = (weekly.songs || []).map((s: any, i: number) =>
    mapRawTrack({ ...s, language: lang === 'All' ? undefined : lang }, i)
  );
  const albums: GaanaCollection[] = (weekly.albums || []).map((a: any) =>
    mapRawCollection(a, 'album')
  );
  const playlists: GaanaCollection[] = (weekly.playlists || []).map((p: any) =>
    mapRawCollection(p, 'playlist')
  );
  const artists: GaanaCollection[] = (weekly.artists || []).map((a: any) =>
    mapRawCollection({ ...a, subText: a.subText ? `${Number(a.subText).toLocaleString()} fans` : '' }, 'artist')
  );

  const topMovers = (resp.top_banner || []).map((m: any) => ({
    rank: m.rank,
    delta: m.delta,
    type: m.type,
    artwork: fixArtworkUrl(m.atw),
    summary: String(m.d_text || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
  }));

  return {
    source: 'https://gaana.com/charts',
    language: lang,
    country,
    category,
    duration: resp.duration || null,
    filters: resp.filter_meta || {
      country: SUPPORTED_COUNTRIES,
      language: SUPPORTED_LANGUAGES.map((l) => ({ key: l, value: l })),
    },
    topMovers,
    counts: {
      songs: songs.length,
      albums: albums.length,
      playlists: playlists.length,
      artists: artists.length,
    },
    data:
      category === 'songs'
        ? { songs }
        : category === 'albums'
          ? { albums }
          : category === 'playlists'
            ? { playlists }
            : category === 'artists'
              ? { artists }
              : { songs, albums, playlists, artists },
  };
}

/**
 * 2. New Songs by Language (Tamil, Malayalam, English, Hindi, Telugu, Kannada, etc.)
 */
export async function getNewSongs(options: { lang?: string; country?: string } = {}) {
  const lang = normalizeLanguage(options.lang || 'Tamil');
  const country = normalizeCountry(options.country || 'in');

  const candidateSeokeys = LANGUAGE_PLAYLIST_SEOKEYS[lang] || LANGUAGE_PLAYLIST_SEOKEYS.Tamil;

  const [chartsRes, topChartsPlRes] = await Promise.allSettled([
    getCharts({ lang, country, category: 'all' }),
    fetchJson<any>(
      `https://apiv2.gaana.com/home/playlist/top-charts?limit=0,12&userlanguage=${encodeURIComponent(lang === 'All' ? 'Hindi' : lang)}`
    ),
  ]);

  const discoveredSeokeys: string[] = [...candidateSeokeys];
  if (topChartsPlRes.status === 'fulfilled' && Array.isArray(topChartsPlRes.value?.entities)) {
    for (const ent of topChartsPlRes.value.entities) {
      if (ent.seokey && !discoveredSeokeys.includes(ent.seokey)) {
        discoveredSeokeys.push(ent.seokey);
      }
    }
  }

  let playlistTracks: GaanaTrack[] = [];
  let playlistSource: { title: string; seokey: string } | null = null;

  for (const seokey of discoveredSeokeys.slice(0, 3)) {
    try {
      const pl = await fetchJson<any>(
        `https://gaana.com/apiv2?type=playlistDetail&seokey=${encodeURIComponent(seokey)}`,
        'POST'
      );
      if (Array.isArray(pl?.tracks) && pl.tracks.length > 0) {
        playlistTracks = pl.tracks.map((t: any, i: number) => mapRawTrack(t, i));
        playlistSource = {
          title: pl.playlist?.title || seokey,
          seokey,
        };
        break;
      }
    } catch {
      // try next playlist candidate
    }
  }

  const chartSongs: GaanaTrack[] =
    chartsRes.status === 'fulfilled' ? chartsRes.value.data.songs || [] : [];
  const chartAlbums: GaanaCollection[] =
    chartsRes.status === 'fulfilled' ? chartsRes.value.data.albums || [] : [];

  // Deduplicate songs by lowercase title
  const seen = new Set<string>();
  const combinedSongs: GaanaTrack[] = [];
  for (const track of [...playlistTracks, ...chartSongs]) {
    const key = track.title.toLowerCase().trim();
    if (!seen.has(key)) {
      seen.add(key);
      combinedSongs.push(track);
    }
  }

  return {
    language: lang,
    country,
    playlistSource,
    count: combinedSongs.length,
    songs: combinedSongs,
    newAlbums: chartAlbums,
  };
}

/**
 * 3. Moods & Genres
 */
export async function getMoodsAndGenres(options: { seokey?: string; limit?: number } = {}) {
  const seokey = sanitizeSeokey(options.seokey);
  const limit = Math.min(Math.max(Number(options.limit || 40), 1), 100);

  if (seokey) {
    // First try genre tracks endpoint
    try {
      const genreData = await fetchJson<any>(
        `https://apiv2.gaana.com/genre/tracks?genre_seokey=${encodeURIComponent(seokey)}&limit=0,${limit}`
      );
      if (Array.isArray(genreData?.tracks) && genreData.tracks.length > 0) {
        return {
          mode: 'tracks',
          seokey,
          count: genreData.tracks.length,
          tracks: genreData.tracks.map((t: any, i: number) => mapRawTrack(t, i)),
        };
      }
    } catch {
      // fall through to playlist detail
    }

    // Fallback: mood/discover entities are often curated playlists
    const pl = await fetchJson<any>(
      `https://gaana.com/apiv2?type=playlistDetail&seokey=${encodeURIComponent(seokey)}`,
      'POST'
    );
    return {
      mode: 'playlist',
      seokey,
      title: pl?.playlist?.title || seokey,
      count: pl?.tracks?.length || 0,
      tracks: (pl?.tracks || []).map((t: any, i: number) => mapRawTrack(t, i)),
    };
  }

  const [discoverRes, romanceRes, partyRes, retroRes, indieRes] = await Promise.allSettled([
    fetchJson<any>('https://apiv2.gaana.com/home/discover/category-listing/178?show_all=1'),
    fetchJson<any>('https://apiv2.gaana.com/home/smartfeed/626?view=all'),
    fetchJson<any>('https://apiv2.gaana.com/home/smartfeed/683?view=all'),
    fetchJson<any>('https://apiv2.gaana.com/home/smartfeed/274?view=all'),
    fetchJson<any>('https://apiv2.gaana.com/home/smartfeed/578?view=all'),
  ]);

  const featured =
    discoverRes.status === 'fulfilled'
      ? (discoverRes.value?.entities || []).map((e: any) => mapRawCollection(e, 'mood'))
      : [];

  const sections = [
    {
      name: 'Romance',
      items:
        romanceRes.status === 'fulfilled'
          ? (romanceRes.value?.entities || []).map((e: any) => mapRawCollection(e, 'playlist'))
          : [],
    },
    {
      name: 'Party & Dance',
      items:
        partyRes.status === 'fulfilled'
          ? (partyRes.value?.entities || []).map((e: any) => mapRawCollection(e, 'playlist'))
          : [],
    },
    {
      name: 'Retro Classics',
      items:
        retroRes.status === 'fulfilled'
          ? (retroRes.value?.entities || []).map((e: any) => mapRawCollection(e, 'playlist'))
          : [],
    },
    {
      name: 'Indie & Chill',
      items:
        indieRes.status === 'fulfilled'
          ? (indieRes.value?.entities || []).map((e: any) => mapRawCollection(e, 'playlist'))
          : [],
    },
  ].filter((s) => s.items.length > 0);

  return {
    mode: 'catalog',
    count: featured.length,
    moodsAndGenres: featured,
    curatedSections: sections,
  };
}

/**
 * 4. Albums (List by language/charts OR full Album Detail + Tracks)
 */
export async function getAlbums(options: {
  lang?: string;
  country?: string;
  seokey?: string;
} = {}) {
  const seokey = sanitizeSeokey(options.seokey);
  if (seokey) {
    let data: any = {};
    try {
      data = await fetchJson<any>(
        `https://gaana.com/apiv2?type=albumDetail&seokey=${encodeURIComponent(seokey)}`,
        'POST'
      );
    } catch {
      data = {};
    }
    if (!data?.tracks?.length) {
      try {
        data = await fetchJson<any>(
          `https://apiv2.gaana.com/album/detail?st=hls&pkc=true&request_type=web&seokey=${encodeURIComponent(seokey)}`
        );
      } catch {
        data = {};
      }
    }
    if (!data?.tracks?.length) {
      const ssr = await fetchSsrState(`/album/${seokey}`);
      if (ssr?.album?.albumDetail) {
        data = ssr.album.albumDetail;
      }
    }
    const albumMeta = data?.album || {};
    const tracks = (data?.tracks || []).map((t: any, i: number) => mapRawTrack(t, i));
    return {
      mode: 'detail',
      album: {
        id: String(albumMeta.album_id || ''),
        seokey: albumMeta.seokey || seokey,
        title: albumMeta.title || tracks[0]?.album || seokey,
        language: albumMeta.language || tracks[0]?.language || undefined,
        releaseDate: albumMeta.release_date || undefined,
        trackCount: tracks.length,
        artwork: fixArtworkUrl(
          albumMeta.artwork ||
            data?.custom_artworks?.['480x480'] ||
            data?.custom_artworks?.['175x175'] ||
            tracks[0]?.artwork
        ),
        gaanaUrl: `https://gaana.com/album/${albumMeta.seokey || seokey}`,
      },
      tracks,
    };
  }

  const lang = normalizeLanguage(options.lang || 'All');
  const country = normalizeCountry(options.country || 'in');
  const charts = await getCharts({ lang, country, category: 'albums' });

  return {
    mode: 'list',
    language: lang,
    country,
    count: charts.data.albums?.length || 0,
    albums: charts.data.albums || [],
  };
}

/**
 * 5. Top Artists (List OR Artist Profile Detail)
 */
export async function getTopArtists(options: {
  lang?: string;
  country?: string;
  page?: number;
  seokey?: string;
} = {}) {
  const seokey = sanitizeSeokey(options.seokey);
  if (seokey) {
    const [detailV1, detailPost] = await Promise.allSettled([
      fetchJson<any>(
        `https://apiv2.gaana.com/artist/entity/detail/v1?seokey=${encodeURIComponent(seokey)}&sortBy=popularity&sortOrder=0`
      ),
      fetchJson<any>(
        `https://gaana.com/apiv2?type=artistDetail&seokey=${encodeURIComponent(seokey)}`,
        'POST'
      ),
    ]);

    const a1 = detailV1.status === 'fulfilled' ? detailV1.value?.artist || {} : {};
    const a2 = detailPost.status === 'fulfilled' ? detailPost.value?.artist?.[0] || {} : {};
    const merged = { ...a2, ...a1 };

    // Also pull top tracks for the artist via search
    let topTracks: GaanaTrack[] = [];
    try {
      const searchRes = await fetchJson<any>(
        `https://gaana.com/apiv2?type=search&keyword=${encodeURIComponent(merged.name || seokey)}&page=0`,
        'POST'
      );
      const trackGroup = (searchRes?.gr || []).find((g: any) => g.ty === 'Track');
      if (trackGroup?.gd) {
        topTracks = trackGroup.gd.slice(0, 15).map((g: any, i: number) => ({
          id: String(g.id || g.iid || i),
          seokey: g.seo || '',
          title: g.ti || '',
          artists: g.sti || merged.name || '',
          artwork: fixArtworkUrl(g.aw),
          language: g.lang || undefined,
          gaanaUrl: g.seo ? `https://gaana.com/song/${g.seo}` : 'https://gaana.com/songs',
        }));
      }
    } catch {
      // ignore optional search enrichment errors
    }

    return {
      mode: 'detail',
      artist: {
        id: String(merged.artist_id || ''),
        seokey: merged.seokey || seokey,
        name: merged.name || seokey,
        songsCount: Number(merged.songs || 0) || undefined,
        albumsCount: Number(merged.albums || 0) || undefined,
        popularity: Number(merged.popularity || 0) || undefined,
        artwork: fixArtworkUrl(merged.atw || merged.artwork),
        gaanaUrl: `https://gaana.com/artist/${merged.seokey || seokey}`,
      },
      topTracks,
    };
  }

  const lang = normalizeLanguage(options.lang || 'All');
  const country = normalizeCountry(options.country || 'in');
  const page = Math.max(0, Math.min(Number(options.page || 0), 25));

  const [chartsRes, artistListRes] = await Promise.allSettled([
    getCharts({ lang, country, category: 'artists' }),
    fetchJson<any>(`https://gaana.com/apiv2?type=artistList&page=${page}`, 'POST'),
  ]);

  const chartedArtists: GaanaCollection[] =
    chartsRes.status === 'fulfilled' ? chartsRes.value.data.artists || [] : [];

  const globalArtists: GaanaCollection[] =
    artistListRes.status === 'fulfilled' && Array.isArray(artistListRes.value?.artist)
      ? artistListRes.value.artist.map((a: any) =>
          mapRawCollection(
            {
              ...a,
              subText: `${Number(a.songs || 0).toLocaleString()} songs · ${Number(a.albums || 0).toLocaleString()} albums`,
            },
            'artist'
          )
        )
      : [];

  return {
    mode: 'list',
    language: lang,
    country,
    page,
    chartedCount: chartedArtists.length,
    globalCount: globalArtists.length,
    chartedArtists,
    globalArtists,
  };
}

/**
 * 6. Playlists (Browse Top / Language / New / Retro / Indie OR Full Playlist Detail + Tracks)
 */
export async function getPlaylists(options: {
  lang?: string;
  category?: string;
  seokey?: string;
} = {}) {
  const seokey = sanitizeSeokey(options.seokey);
  if (seokey) {
    let pl: any = {};
    try {
      pl = await fetchJson<any>(
        `https://gaana.com/apiv2?type=playlistDetail&seokey=${encodeURIComponent(seokey)}`,
        'POST'
      );
    } catch {
      pl = {};
    }
    if (!pl?.tracks?.length) {
      const ssr = await fetchSsrState(`/playlist/${seokey}`);
      if (ssr?.playlist?.playlistDetail) {
        pl = ssr.playlist.playlistDetail;
      }
    }
    const meta = pl?.playlist || {};
    const tracks = (pl?.tracks || []).map((t: any, i: number) => mapRawTrack(t, i));
    return {
      mode: 'detail',
      playlist: {
        id: String(meta.playlist_id || ''),
        seokey: meta.seokey || seokey,
        title: meta.title || seokey,
        language: meta.language || undefined,
        trackCount: tracks.length,
        favoriteCount: Number(pl?.favorite_count || 0) || undefined,
        artwork: fixArtworkUrl(meta.artwork || tracks[0]?.artwork),
        gaanaUrl: `https://gaana.com/playlist/${meta.seokey || seokey}`,
      },
      tracks,
    };
  }

  const lang = normalizeLanguage(options.lang || 'All');
  const category = (options.category || 'top-charts').toLowerCase();

  let url = `https://apiv2.gaana.com/home/playlist/top-charts?limit=0,40${
    lang !== 'All' ? `&userlanguage=${encodeURIComponent(lang)}` : ''
  }`;
  if (category === 'top-playlists') url = 'https://apiv2.gaana.com/home/smartfeed/596?view=all';
  if (category === 'just-arrived') url = 'https://apiv2.gaana.com/home/smartfeed/603?view=all';
  if (category === 'retro') url = 'https://apiv2.gaana.com/home/smartfeed/274?view=all';
  if (category === 'indie') url = 'https://apiv2.gaana.com/home/smartfeed/578?view=all';

  const data = await fetchJson<any>(url);
  const playlists = (data?.entities || []).map((e: any) => mapRawCollection(e, 'playlist'));

  return {
    mode: 'list',
    language: lang,
    category,
    count: playlists.length,
    playlists,
  };
}

/**
 * 7. Radio (Stations by category OR Live Station Tracks)
 */
export async function getRadio(options: { category?: string; seokey?: string } = {}) {
  const seokey = sanitizeSeokey(options.seokey);
  if (seokey) {
    const live = await fetchJson<any>(
      `https://apiv2.gaana.com/web/radio-live/${encodeURIComponent(seokey)}`
    );
    const tracks = (live?.tracks || []).map((t: any, i: number) => mapRawTrack(t, i));
    const st = live?.currentstation || {};
    const relatedStations = (live?.relatedradio || []).map((r: any) =>
      mapRawCollection({ ...r, subText: r.description || r.language }, 'radio')
    );
    return {
      mode: 'station',
      station: {
        id: String(st.id || ''),
        seokey,
        title: st.title || seokey,
        description: st.page_desc || st.description || undefined,
        language: st.language || undefined,
        favoriteCount: Number(st.favorite_count || 0) || undefined,
        status: st.status || 'active',
        artwork: fixArtworkUrl(st.artwork_large || st.atw || st.artwork || tracks[0]?.artwork),
        gaanaUrl: `https://gaana.com/radio/${seokey}`,
      },
      tracks,
      stations: relatedStations,
    };
  }

  const allowedCategories = new Set(['popular', 'artist', 'mood', 'latest']);
  const category = allowedCategories.has((options.category || '').toLowerCase())
    ? options.category!.toLowerCase()
    : 'popular';

  const data = await fetchJson<any>(
    `https://apiv2.gaana.com/home/gaana-radio/${category}?limit=0,40`
  );
  const stations = (data?.entities || []).map((e: any) => mapRawCollection(e, 'radio'));

  return {
    mode: 'list',
    category,
    count: stations.length,
    stations,
  };
}

/**
 * 8. Podcasts (Directory from Gaana Podcast SSR OR Podcast Show Detail)
 */
export async function getPodcasts(options: { seokey?: string } = {}) {
  const seokey = sanitizeSeokey(options.seokey);
  if (seokey) {
    const data = await fetchJson<any>(
      `https://apiv2.gaana.com/podcast/entity/detail?seokey=${encodeURIComponent(seokey)}`
    );
    const info = data?.long_podcast || {};
    const episodes = (data?.tracks || data?.episodes || []).map((t: any, i: number) =>
      mapRawTrack(t, i)
    );
    return {
      mode: 'detail',
      podcast: {
        id: String(info.podcast_id || ''),
        seokey,
        title: info.title || seokey,
        language: info.language || undefined,
        description: info.description || undefined,
        artwork: fixArtworkUrl(info.atw || info.artwork),
        gaanaUrl: `https://gaana.com/podcast/${seokey}`,
      },
      episodes,
    };
  }

  const ssr = await fetchSsrState('/podcast');
  const rawList = ssr?.podcast?.podcastList || [];
  const sections = rawList
    .filter((sec: any) => Array.isArray(sec?.content?.entities) && sec.content.entities.length > 0)
    .map((sec: any) => ({
      title: sec.entity_description || sec.ga_header || 'Podcasts',
      items: sec.content.entities.map((e: any) => mapRawCollection(e, 'podcast')),
    }));

  return {
    mode: 'directory',
    sectionCount: sections.length,
    totalShows: sections.reduce((acc: number, s: any) => acc + s.items.length, 0),
    sections,
  };
}

/**
 * 9. Search & Song Metadata
 */
export async function searchGaana(options: { q: string; page?: number }) {
  const q = (options.q || '').trim().slice(0, 120);
  if (!q) {
    return { query: '', results: { tracks: [], albums: [], playlists: [], artists: [] } };
  }
  const page = Math.max(0, Math.min(Number(options.page || 0), 20));
  const data = await fetchJson<any>(
    `https://gaana.com/apiv2?type=search&keyword=${encodeURIComponent(q)}&page=${page}`,
    'POST'
  );

  const groups = data?.gr || [];
  const extract = (typeName: string) => {
    const grp = groups.find((g: any) => g.ty === typeName);
    return grp?.gd || [];
  };

  const mix = extract('Mix');

  const tracks = (extract('Track').length ? extract('Track') : mix.filter((x: any) => x.ty === 'Track')).map(
    (g: any, i: number) => ({
      id: String(g.id || g.iid || i),
      seokey: g.seo || '',
      title: g.ti || '',
      artists: g.sti || '',
      artwork: fixArtworkUrl(g.aw),
      language: g.lang || undefined,
      gaanaUrl: g.seo ? `https://gaana.com/song/${g.seo}` : 'https://gaana.com/songs',
    })
  );

  const albums = (extract('Album').length ? extract('Album') : mix.filter((x: any) => x.ty === 'Album')).map(
    (g: any) => mapRawCollection({ id: g.id, seokey: g.seo, name: g.ti, subText: g.sti, artwork: g.aw, language: g.lang }, 'album')
  );

  const playlists = (extract('Playlist').length ? extract('Playlist') : mix.filter((x: any) => x.ty === 'Playlist')).map(
    (g: any) => mapRawCollection({ id: g.id, seokey: g.seo, name: g.ti, subText: g.sti, artwork: g.aw, language: g.lang }, 'playlist')
  );

  const artists = (extract('Artist').length ? extract('Artist') : mix.filter((x: any) => x.ty === 'Artist')).map(
    (g: any) => mapRawCollection({ id: g.id, seokey: g.seo, name: g.ti, subText: g.sti, artwork: g.aw, language: g.lang }, 'artist')
  );

  return {
    query: q,
    page,
    results: { tracks, albums, playlists, artists },
  };
}

export async function getSongInfo(options: { seokey: string }) {
  const seokey = sanitizeSeokey(options.seokey);
  if (!seokey) throw new Error('Missing song seokey parameter');
  const data = await fetchJson<any>(
    `https://gaana.com/apiv2?type=songInfo&seokey=${encodeURIComponent(seokey)}`,
    'POST'
  );
  return {
    track: mapRawTrack(data),
    rawMeta: {
      albumId: data.album_id,
      trackId: data.track_id,
      releaseDate: data.release_date,
      popularity: data.popularity,
      parentalWarning: data.parental_warning,
    },
  };
}

/**
 * Unified Web Fetch Router (used by Cloudflare Workers, Cloudflare Pages Functions, and Express)
 */
export async function handleGaanaApiRequest(request: Request): Promise<Response> {
  const corsHeaders: Record<string, string> = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=300, s-maxage=600',
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (request.method !== 'GET') {
    return new Response(
      JSON.stringify({ ok: false, error: 'Method not allowed. Use GET.' }),
      { status: 405, headers: corsHeaders }
    );
  }

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const params = url.searchParams;

  try {
    let payload: unknown;

    if (path === '/api' || path === '/api/health' || path === '/') {
      payload = {
        service: 'Gaana Edge Music API',
        runtime: 'Cloudflare Workers / Cloudflare Pages / Node.js',
        endpoints: [
          '/api/charts?lang=Tamil&country=in&category=all',
          '/api/new-songs?lang=Tamil',
          '/api/moods-genres?seokey=',
          '/api/albums?lang=Hindi&seokey=',
          '/api/artists?lang=All&page=0&seokey=',
          '/api/playlists?lang=Tamil&category=top-charts&seokey=',
          '/api/radio?category=popular&seokey=',
          '/api/podcasts?seokey=',
          '/api/song?seokey=tum-hi-ho',
          '/api/search?q=anirudh&page=0',
        ],
        languages: SUPPORTED_LANGUAGES,
        countries: SUPPORTED_COUNTRIES,
      };
    } else if (path === '/api/charts') {
      payload = await getCharts({
        lang: params.get('lang') || 'All',
        country: params.get('country') || 'in',
        category: params.get('category') || 'all',
      });
    } else if (path === '/api/new-songs') {
      payload = await getNewSongs({
        lang: params.get('lang') || 'Tamil',
        country: params.get('country') || 'in',
      });
    } else if (path === '/api/moods-genres') {
      payload = await getMoodsAndGenres({
        seokey: params.get('seokey') || undefined,
        limit: Number(params.get('limit') || 40),
      });
    } else if (path === '/api/albums') {
      payload = await getAlbums({
        lang: params.get('lang') || 'All',
        country: params.get('country') || 'in',
        seokey: params.get('seokey') || undefined,
      });
    } else if (path === '/api/artists') {
      payload = await getTopArtists({
        lang: params.get('lang') || 'All',
        country: params.get('country') || 'in',
        page: Number(params.get('page') || 0),
        seokey: params.get('seokey') || undefined,
      });
    } else if (path === '/api/playlists') {
      payload = await getPlaylists({
        lang: params.get('lang') || 'All',
        category: params.get('category') || 'top-charts',
        seokey: params.get('seokey') || undefined,
      });
    } else if (path === '/api/radio') {
      payload = await getRadio({
        category: params.get('category') || 'popular',
        seokey: params.get('seokey') || undefined,
      });
    } else if (path === '/api/podcasts') {
      payload = await getPodcasts({
        seokey: params.get('seokey') || undefined,
      });
    } else if (path === '/api/song') {
      payload = await getSongInfo({
        seokey: params.get('seokey') || '',
      });
    } else if (path === '/api/search') {
      payload = await searchGaana({
        q: params.get('q') || '',
        page: Number(params.get('page') || 0),
      });
    } else {
      return new Response(
        JSON.stringify({ ok: false, error: `Unknown endpoint: ${path}` }),
        { status: 404, headers: corsHeaders }
      );
    }

    return new Response(
      JSON.stringify({ ok: true, timestamp: new Date().toISOString(), ...((payload && typeof payload === 'object') ? payload : { data: payload }) }, null, 2),
      { status: 200, headers: corsHeaders }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: err?.message || 'Unexpected upstream error',
      }),
      { status: 502, headers: corsHeaders }
    );
  }
}
