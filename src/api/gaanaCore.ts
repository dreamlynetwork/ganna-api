/**
 * Universal Gaana Music API Engine
 * Zero Node-only dependencies — runs identically on:
 *   - Cloudflare Workers
 *   - Cloudflare Pages Functions
 *   - Node.js / Express (AI Studio Preview & Production)
 */

export const SUPPORTED_LANGUAGES = [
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
  Bhojpuri: ['gaana-dj-bhojpuri-top-50'],
  Marathi: ['gaana-dj-marathi-top-50'],
  Gujarati: ['gaana-dj-gujarati-top-50'],
  Haryanvi: ['gaana-dj-haryanvi-top-50'],
  Urdu: ['gaana-dj-ghazal-top-50'],
  Assamese: ['gaana-dj-assamese-top-50'],
  Rajasthani: ['gaana-dj-rajasthani-top-50'],
  Odia: ['gaana-dj-odia-top-50'],
  All: ['gaana-dj-hindi-top-50-1', 'gaana-dj-tamil-top-50-2', 'gaana-dj-english-top-50'],
};

const ALLOWED_UPSTREAM_HOSTS = new Set([
  'gaana.com',
  'apiv2.gaana.com',
  'charts.gaana.com',
]);

const GAANA_STREAM_KEY_B64 = 'Z3kxdCNiQGpsKGIkd3RtZQ==';

const GAANA_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/json, text/plain, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  Referer: 'https://gaana.com/',
};

export interface DecryptedStreams {
  high?: string;
  medium?: string;
  auto?: string;
}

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
  streamUrl?: string;
  streamUrls?: DecryptedStreams;
  gaanaUrl: string;
}

export interface GaanaCollection {
  id: string;
  seokey: string;
  title: string;
  subtitle?: string;
  language?: string;
  artwork: string;
  type: 'album' | 'playlist' | 'artist' | 'radio' | 'podcast' | 'mood' | 'genre' | 'label';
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

let cachedCryptoKey: CryptoKey | null = null;

async function getStreamCryptoKey(): Promise<CryptoKey> {
  if (cachedCryptoKey) return cachedCryptoKey;
  const raw = Uint8Array.from(atob(GAANA_STREAM_KEY_B64), (c) => c.charCodeAt(0));
  cachedCryptoKey = await crypto.subtle.importKey(
    'raw',
    raw,
    { name: 'AES-CBC' },
    false,
    ['decrypt']
  );
  return cachedCryptoKey;
}

export async function decryptGaanaStreamUrl(encryptedMsg: string | undefined | null): Promise<string | undefined> {
  if (!encryptedMsg || typeof encryptedMsg !== 'string' || encryptedMsg.length < 20) {
    return undefined;
  }
  try {
    const offset = parseInt(encryptedMsg.substring(0, 1), 10);
    if (Number.isNaN(offset)) return undefined;
    const ivStr = encryptedMsg.substring(offset, offset + 16);
    const cipherB64 = encryptedMsg.substring(offset + 16);
    if (ivStr.length !== 16 || !cipherB64) return undefined;

    const ivBytes = new TextEncoder().encode(ivStr);
    const cipherBytes = Uint8Array.from(atob(cipherB64), (c) => c.charCodeAt(0));
    const key = await getStreamCryptoKey();
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-CBC', iv: ivBytes },
      key,
      cipherBytes
    );
    const decoded = new TextDecoder().decode(decrypted).trim();
    return decoded.startsWith('http') ? decoded : undefined;
  } catch {
    return undefined;
  }
}

async function extractDecryptedStreams(urlsObj: any): Promise<DecryptedStreams | undefined> {
  if (!urlsObj || typeof urlsObj !== 'object') return undefined;
  const [high, medium, auto] = await Promise.all([
    decryptGaanaStreamUrl(urlsObj?.high?.message),
    decryptGaanaStreamUrl(urlsObj?.medium?.message),
    decryptGaanaStreamUrl(urlsObj?.auto?.message),
  ]);
  if (!high && !medium && !auto) return undefined;
  return {
    ...(high ? { high } : {}),
    ...(medium ? { medium } : {}),
    ...(auto ? { auto } : {}),
  };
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

async function mapTracksWithStreams(rawTracks: any[]): Promise<GaanaTrack[]> {
  return Promise.all(
    rawTracks.map(async (t, i) => {
      const mapped = mapRawTrack(t, i);
      if (t?.urls) {
        const decrypted = await extractDecryptedStreams(t.urls);
        if (decrypted) {
          mapped.streamUrls = decrypted;
          mapped.streamUrl = decrypted.high || decrypted.medium || decrypted.auto;
        }
      }
      return mapped;
    })
  );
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
              : type === 'label'
                ? 'music-label'
                : 'genre';

  const primaryArtists = Array.isArray(item.primaryartist)
    ? item.primaryartist.map((a: any) => a?.name).filter(Boolean).join(', ')
    : Array.isArray(item.artist)
      ? item.artist.map((a: any) => a?.name).filter(Boolean).join(', ')
      : item.entity_info?.find((e: any) => e.key === 'primaryartist' || e.key === 'artists')?.value
          ?.map((v: any) => v?.name)
          .filter(Boolean)
          .join(', ');

  return {
    id: String(item.entity_id || item.artist_id || item.album_id || item.playlist_id || item.genre_id || item.group_id || item.id || seokey),
    seokey,
    title: item.name || item.title || item.vendor_name || 'Untitled',
    subtitle:
      item.subText ||
      item.description ||
      primaryArtists ||
      (item.albumcount ? `${Number(item.albumcount).toLocaleString()} albums` : undefined) ||
      (item.pop_all ? `${Math.round(Number(item.pop_all) / 1e6).toLocaleString()}M plays` : undefined) ||
      undefined,
    language: item.language || undefined,
    artwork: fixArtworkUrl(
      item.atw || item.artwork_175x175 || item.custom_artworks?.['175x175'] || item.artwork || item.artwork_large
    ),
    type,
    rank: item.rank !== undefined ? Number(item.rank) : undefined,
    rankDelta: item.rDelta !== undefined ? Number(item.rDelta) : undefined,
    streams: item.streams !== undefined ? Number(item.streams) : undefined,
    trackCount: Number(item.trackcount || 0) || undefined,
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
 * 2. New Releases & New Songs (https://gaana.com/newrelease/)
 */
export async function getNewSongs(options: {
  lang?: string;
  country?: string;
  page?: number;
  pages?: number;
} = {}) {
  const lang = normalizeLanguage(options.lang || 'Tamil');
  const country = normalizeCountry(options.country || 'in');
  const langSlug = lang === 'All' ? '' : lang.toLowerCase();
  const startPage = Math.max(1, Number(options.page || 1) || 1);
  const pagesToFetch = Math.max(1, Math.min(Number(options.pages || 2) || 2, 10));

  const candidateSeokeys = LANGUAGE_PLAYLIST_SEOKEYS[lang] || LANGUAGE_PLAYLIST_SEOKEYS.Tamil;
  const pageIndices = Array.from({ length: pagesToFetch }, (_, i) => startPage + i);

  const [chartsRes, topChartsPlRes, ...newReleaseSsrs] = await Promise.allSettled([
    getCharts({ lang, country, category: 'all' }),
    fetchJson<any>(
      `https://apiv2.gaana.com/home/playlist/top-charts?limit=0,500${lang !== 'All' ? `&userlanguage=${encodeURIComponent(lang)}` : ''}`
    ),
    ...pageIndices.map((p) =>
      fetchSsrState(langSlug ? `/newrelease/${langSlug}${p > 1 ? `?page=${p}` : ''}` : `/newrelease/${p > 1 ? `?page=${p}` : ''}`)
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

  // Fetch up to 4 top playlists for the language in parallel to gather full song catalog
  const playlistResults = await Promise.allSettled(
    discoveredSeokeys.slice(0, 4).map((seokey) =>
      fetchJson<any>(
        `https://gaana.com/apiv2?type=playlistDetail&seokey=${encodeURIComponent(seokey)}`,
        'POST'
      ).then((pl) => ({ seokey, pl }))
    )
  );

  const playlistTracks: GaanaTrack[] = [];
  let playlistSource: { title: string; seokey: string } | null = null;

  for (const res of playlistResults) {
    if (res.status === 'fulfilled' && Array.isArray(res.value.pl?.tracks) && res.value.pl.tracks.length > 0) {
      if (!playlistSource) {
        playlistSource = {
          title: res.value.pl.playlist?.title || res.value.seokey,
          seokey: res.value.seokey,
        };
      }
      const mapped = await mapTracksWithStreams(res.value.pl.tracks);
      playlistTracks.push(...mapped);
    }
  }

  const chartSongs: GaanaTrack[] =
    chartsRes.status === 'fulfilled' ? chartsRes.value.data.songs || [] : [];
  const chartAlbums: GaanaCollection[] =
    chartsRes.status === 'fulfilled' ? chartsRes.value.data.albums || [] : [];

  const ssrReleases: GaanaCollection[] = [];
  for (const res of newReleaseSsrs) {
    if (res.status === 'fulfilled' && Array.isArray(res.value?.global?.miscNewRelease?.entities)) {
      for (const e of res.value.global.miscNewRelease.entities) {
        ssrReleases.push(mapRawCollection(e, 'album'));
      }
    }
  }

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

  // Deduplicate albums
  const seenAlb = new Set<string>();
  const newAlbums: GaanaCollection[] = [];
  for (const alb of [...ssrReleases, ...chartAlbums]) {
    const k = (alb.seokey || alb.title).toLowerCase();
    if (!seenAlb.has(k)) {
      seenAlb.add(k);
      newAlbums.push(alb);
    }
  }

  return {
    source: langSlug ? `https://gaana.com/newrelease/${langSlug}` : 'https://gaana.com/newrelease/',
    language: lang,
    country,
    page: startPage,
    playlistSource,
    count: combinedSongs.length,
    albumCount: newAlbums.length,
    songs: combinedSongs,
    newAlbums,
  };
}

/**
 * 2b. Old Songs (https://gaana.com/old-songs/)
 */
export async function getOldSongs(options: { lang?: string; page?: number; pages?: number } = {}) {
  const lang = normalizeLanguage(options.lang || 'Hindi');
  const langSlug = lang === 'All' ? '' : lang.toLowerCase();
  const startPage = Math.max(1, Number(options.page || 1) || 1);
  const pagesToFetch = Math.max(1, Math.min(Number(options.pages || 3) || 3, 10));

  const pageIndices = Array.from({ length: pagesToFetch }, (_, i) => startPage + i);
  const basePath = langSlug ? `/old-songs/${langSlug}` : '/old-songs/';

  const ssrResults = await Promise.allSettled(
    pageIndices.map((p) => fetchSsrState(p > 1 ? `${basePath}?page=${p}` : basePath))
  );

  const rawTracks: any[] = [];
  for (const res of ssrResults) {
    if (res.status === 'fulfilled' && Array.isArray(res.value?.song?.oldSongsList?.tracks)) {
      rawTracks.push(...res.value.song.oldSongsList.tracks);
    }
  }

  // Fallback to default /old-songs/ if language slug page has no tracks
  if (!rawTracks.length && langSlug) {
    const fallbackSsr = await fetchSsrState('/old-songs/').catch(() => null);
    if (Array.isArray(fallbackSsr?.song?.oldSongsList?.tracks)) {
      rawTracks.push(...fallbackSsr.song.oldSongsList.tracks);
    }
  }

  const seen = new Set<string>();
  const dedupedRaw: any[] = [];
  for (const t of rawTracks) {
    const key = String(t.seokey || t.track_id || t.track_title || '').toLowerCase();
    if (key && !seen.has(key)) {
      seen.add(key);
      dedupedRaw.push(t);
    }
  }

  const tracks = await mapTracksWithStreams(dedupedRaw);

  return {
    source: `https://gaana.com${basePath}`,
    language: lang,
    page: startPage,
    count: tracks.length,
    tracks,
  };
}

/**
 * 3. Moods & Genres (https://gaana.com/genre)
 */
export async function getMoodsAndGenres(options: { seokey?: string; limit?: number } = {}) {
  const seokey = sanitizeSeokey(options.seokey);
  const limit = Math.max(Number(options.limit || 500) || 500, 1);

  if (seokey) {
    try {
      const genreData = await fetchJson<any>(
        `https://apiv2.gaana.com/genre/tracks?genre_seokey=${encodeURIComponent(seokey)}&limit=0,${limit}`
      );
      if (Array.isArray(genreData?.tracks) && genreData.tracks.length > 0) {
        return {
          mode: 'tracks',
          seokey,
          count: genreData.tracks.length,
          tracks: await mapTracksWithStreams(genreData.tracks),
        };
      }
    } catch {
      // fall through to playlist detail
    }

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
      const ssr = await fetchSsrState(`/playlist/${seokey}`).catch(() => null);
      if (ssr?.playlist?.playlistDetail) pl = ssr.playlist.playlistDetail;
    }

    const tracks = await mapTracksWithStreams(pl?.tracks || []);
    return {
      mode: 'playlist',
      seokey,
      title: pl?.playlist?.title || seokey,
      count: tracks.length,
      tracks,
    };
  }

  const [discoverRes, genreSsrRes, romanceRes, partyRes, retroRes, indieRes] = await Promise.allSettled([
    fetchJson<any>('https://apiv2.gaana.com/home/discover/category-listing/178?show_all=1'),
    fetchSsrState('/genre'),
    fetchJson<any>('https://apiv2.gaana.com/home/smartfeed/626?view=all'),
    fetchJson<any>('https://apiv2.gaana.com/home/smartfeed/683?view=all'),
    fetchJson<any>('https://apiv2.gaana.com/home/smartfeed/274?view=all'),
    fetchJson<any>('https://apiv2.gaana.com/home/smartfeed/578?view=all'),
  ]);

  const featured =
    discoverRes.status === 'fulfilled'
      ? (discoverRes.value?.entities || []).map((e: any) => mapRawCollection(e, 'mood'))
      : [];

  const allGenres =
    genreSsrRes.status === 'fulfilled' && Array.isArray(genreSsrRes.value?.genre?.genreList?.genre)
      ? genreSsrRes.value.genre.genreList.genre.map((g: any) => mapRawCollection(g, 'genre'))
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
    source: 'https://gaana.com/genre',
    mode: 'catalog',
    count: featured.length,
    genreCount: allGenres.length,
    moodsAndGenres: featured,
    genres: allGenres,
    curatedSections: sections,
  };
}

/**
 * 4. Albums (https://gaana.com/album + Album Detail + Decrypted Streams)
 */
export async function getAlbums(options: {
  lang?: string;
  country?: string;
  page?: number;
  pages?: number;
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
      const ssr = await fetchSsrState(`/album/${seokey}`).catch(() => null);
      if (ssr?.album?.albumDetail) {
        data = ssr.album.albumDetail;
      }
    }
    const albumMeta = data?.album || {};
    const tracks = await mapTracksWithStreams(data?.tracks || []);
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
  const langSlug = lang === 'All' ? '' : lang.toLowerCase();
  const startPage = Math.max(0, Number(options.page || 0) || 0);
  const pagesToFetch = Math.max(1, Math.min(Number(options.pages || 3) || 3, 15));
  const pageIndices = Array.from({ length: pagesToFetch }, (_, i) => startPage + i);

  const [chartsRes, albumSsrRes, ...albumListPages] = await Promise.allSettled([
    startPage === 0 ? getCharts({ lang, country, category: 'albums' }) : Promise.resolve(null),
    startPage === 0 ? fetchSsrState(langSlug ? `/album/${langSlug}` : '/album') : Promise.resolve(null),
    ...pageIndices.map((p) =>
      fetchJson<any>(
        `https://gaana.com/apiv2?type=albumList&page=${p}${lang !== 'All' ? `&language=${encodeURIComponent(lang)}` : ''}`,
        'POST'
      )
    ),
  ]);

  const ssrAlbums: GaanaCollection[] =
    albumSsrRes.status === 'fulfilled' && Array.isArray(albumSsrRes.value?.album?.albumList?.album)
      ? albumSsrRes.value.album.albumList.album.map((a: any) => mapRawCollection(a, 'album'))
      : [];

  const pagedAlbums: GaanaCollection[] = [];
  for (const res of albumListPages) {
    if (res.status === 'fulfilled' && Array.isArray(res.value?.album)) {
      for (const a of res.value.album) {
        pagedAlbums.push(mapRawCollection(a, 'album'));
      }
    }
  }

  const chartAlbums: GaanaCollection[] =
    chartsRes.status === 'fulfilled' && chartsRes.value ? chartsRes.value.data.albums || [] : [];

  const seen = new Set<string>();
  const combined: GaanaCollection[] = [];
  for (const a of [...ssrAlbums, ...pagedAlbums, ...chartAlbums]) {
    const key = (a.seokey || a.title).toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(a);
    }
  }

  return {
    source: langSlug ? `https://gaana.com/album/${langSlug}` : 'https://gaana.com/album',
    mode: 'list',
    language: lang,
    country,
    page: startPage,
    pagesFetched: pagesToFetch,
    nextPage: startPage + pagesToFetch,
    count: combined.length,
    albums: combined,
  };
}

/**
 * 5. Top Artists (https://gaana.com/artist)
 */
export async function getTopArtists(options: {
  lang?: string;
  country?: string;
  page?: number;
  pages?: number;
  seokey?: string;
} = {}) {
  const seokey = sanitizeSeokey(options.seokey);
  if (seokey) {
    const [detailV1, detailPost, artistSsr] = await Promise.allSettled([
      fetchJson<any>(
        `https://apiv2.gaana.com/artist/entity/detail/v1?seokey=${encodeURIComponent(seokey)}&sortBy=popularity&sortOrder=0`
      ),
      fetchJson<any>(
        `https://gaana.com/apiv2?type=artistDetail&seokey=${encodeURIComponent(seokey)}`,
        'POST'
      ),
      fetchSsrState(`/artist/${seokey}`),
    ]);

    const a1 = detailV1.status === 'fulfilled' ? detailV1.value?.artist || {} : {};
    const a2 = detailPost.status === 'fulfilled' ? detailPost.value?.artist?.[0] || {} : {};
    const a3 =
      artistSsr.status === 'fulfilled' ? artistSsr.value?.artist?.artistDetail?.artist?.[0] || {} : {};
    const merged = { ...a3, ...a2, ...a1 };
    const section = artistSsr.status === 'fulfilled' ? artistSsr.value?.artist?.artistSection || {} : {};

    // Collect tracks from artistSection + multi-page search
    const rawSectionTracks = Array.isArray(section?.top_songs?.entities)
      ? section.top_songs.entities
      : Array.isArray(section?.top_songs?.tracks)
        ? section.top_songs.tracks
        : [];
    const ssrTracks = await mapTracksWithStreams(rawSectionTracks);

    let searchTracks: GaanaTrack[] = [];
    try {
      const searchPages = await Promise.allSettled([0, 1, 2].map((p) =>
        fetchJson<any>(
          `https://gaana.com/apiv2?type=search&keyword=${encodeURIComponent(merged.name || seokey)}&page=${p}`,
          'POST'
        )
      ));
      for (const sp of searchPages) {
        if (sp.status === 'fulfilled') {
          const trackGroup = (sp.value?.gr || []).find((g: any) => g.ty === 'Track');
          if (trackGroup?.gd) {
            for (let i = 0; i < trackGroup.gd.length; i++) {
              const g = trackGroup.gd[i];
              searchTracks.push({
                id: String(g.id || g.iid || i),
                seokey: g.seo || '',
                title: g.ti || '',
                artists: g.sti || merged.name || '',
                artwork: fixArtworkUrl(g.aw),
                language: g.lang || undefined,
                gaanaUrl: g.seo ? `https://gaana.com/song/${g.seo}` : 'https://gaana.com/songs',
              });
            }
          }
        }
      }
    } catch {
      // ignore optional search enrichment errors
    }

    const seenTracks = new Set<string>();
    const topTracks: GaanaTrack[] = [];
    for (const tr of [...ssrTracks, ...searchTracks]) {
      const k = (tr.seokey || tr.title).toLowerCase();
      if (k && !seenTracks.has(k)) {
        seenTracks.add(k);
        topTracks.push(tr);
      }
    }

    const artistAlbums: GaanaCollection[] = (section?.top_albums?.entities || []).map((e: any) =>
      mapRawCollection(e, 'album')
    );

    let artistPlaylists: GaanaCollection[] = (section?.top_playlists?.entities || []).map((e: any) =>
      mapRawCollection(e, 'playlist')
    );
    if (merged.artist_id) {
      try {
        const plData = await fetchJson<any>(
          `https://apiv2.gaana.com/home/artist/playlist/${encodeURIComponent(String(merged.artist_id))}?limit=0,500`
        );
        if (Array.isArray(plData?.entities)) {
          const seenPl = new Set<string>(artistPlaylists.map((p) => (p.seokey || p.title).toLowerCase()));
          for (const e of plData.entities) {
            const mapped = mapRawCollection(e, 'playlist');
            const k = (mapped.seokey || mapped.title).toLowerCase();
            if (!seenPl.has(k)) {
              seenPl.add(k);
              artistPlaylists.push(mapped);
            }
          }
        }
      } catch {
        // ignore optional playlist listing error
      }
    }

    const similarArtists: GaanaCollection[] = (section?.similar_artists?.entities || []).map((e: any) =>
      mapRawCollection(e, 'artist')
    );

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
      albums: artistAlbums,
      playlists: artistPlaylists,
      similarArtists,
    };
  }

  const lang = normalizeLanguage(options.lang || 'All');
  const country = normalizeCountry(options.country || 'in');
  const startPage = Math.max(0, Number(options.page || 0) || 0);
  const pagesToFetch = Math.max(1, Math.min(Number(options.pages || 3) || 3, 15));
  const pageIndices = Array.from({ length: pagesToFetch }, (_, i) => startPage + i);

  const [chartsRes, artistSsrRes, ...artistListPages] = await Promise.allSettled([
    startPage === 0 ? getCharts({ lang, country, category: 'artists' }) : Promise.resolve(null),
    startPage === 0 ? fetchSsrState('/artist') : Promise.resolve(null),
    ...pageIndices.map((p) =>
      fetchJson<any>(`https://gaana.com/apiv2?type=artistList&page=${p}`, 'POST')
    ),
  ]);

  const chartedArtists: GaanaCollection[] =
    chartsRes.status === 'fulfilled' && chartsRes.value ? chartsRes.value.data.artists || [] : [];

  const rawGlobal: any[] = [];
  for (const res of artistListPages) {
    if (res.status === 'fulfilled' && Array.isArray(res.value?.artist)) {
      rawGlobal.push(...res.value.artist);
    }
  }

  if (
    rawGlobal.length === 0 &&
    artistSsrRes.status === 'fulfilled' &&
    Array.isArray(artistSsrRes.value?.artist?.artistList?.artist)
  ) {
    rawGlobal.push(...artistSsrRes.value.artist.artistList.artist);
  }

  const seenArtists = new Set<string>();
  const globalArtists: GaanaCollection[] = [];
  for (const a of rawGlobal) {
    const mapped = mapRawCollection(
      {
        ...a,
        subText: `${Number(a.songs || 0).toLocaleString()} songs · ${Number(a.albums || 0).toLocaleString()} albums`,
      },
      'artist'
    );
    const k = (mapped.seokey || mapped.title).toLowerCase();
    if (!seenArtists.has(k)) {
      seenArtists.add(k);
      globalArtists.push(mapped);
    }
  }

  return {
    source: 'https://gaana.com/artist',
    mode: 'list',
    language: lang,
    country,
    page: startPage,
    pagesFetched: pagesToFetch,
    nextPage: startPage + pagesToFetch,
    chartedCount: chartedArtists.length,
    globalCount: globalArtists.length,
    chartedArtists,
    globalArtists,
  };
}

/**
 * 6. Playlists (https://gaana.com/playlist/ + Full Tracklist + Decrypted Streams)
 */
export async function getPlaylists(options: {
  lang?: string;
  category?: string;
  page?: number;
  pages?: number;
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
      const ssr = await fetchSsrState(`/playlist/${seokey}`).catch(() => null);
      if (ssr?.playlist?.playlistDetail) {
        pl = ssr.playlist.playlistDetail;
      }
    }
    const meta = pl?.playlist || {};
    const tracks = await mapTracksWithStreams(pl?.tracks || []);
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
  const startPage = Math.max(0, Number(options.page || 0) || 0);
  const pagesToFetch = Math.max(1, Math.min(Number(options.pages || 3) || 3, 15));
  const pageIndices = Array.from({ length: pagesToFetch }, (_, i) => startPage + i);

  let url = `https://apiv2.gaana.com/home/playlist/top-charts?limit=0,500${
    lang !== 'All' ? `&userlanguage=${encodeURIComponent(lang)}` : ''
  }`;
  if (category === 'top-playlists') url = 'https://apiv2.gaana.com/home/smartfeed/596?view=all';
  if (category === 'just-arrived') url = 'https://apiv2.gaana.com/home/smartfeed/603?view=all';
  if (category === 'retro') url = 'https://apiv2.gaana.com/home/smartfeed/274?view=all';
  if (category === 'indie') url = 'https://apiv2.gaana.com/home/smartfeed/578?view=all';

  const [primaryRes, ssrRes, ...pagedPlRes] = await Promise.allSettled([
    startPage === 0 ? fetchJson<any>(url) : Promise.resolve(null),
    startPage === 0 ? fetchSsrState('/playlist/') : Promise.resolve(null),
    ...pageIndices.map((p) =>
      fetchJson<any>(
        `https://gaana.com/apiv2?type=playlistList&page=${p}${lang !== 'All' ? `&language=${encodeURIComponent(lang)}` : ''}`,
        'POST'
      )
    ),
  ]);

  const combinedRaw: any[] = [];
  if (primaryRes.status === 'fulfilled' && Array.isArray(primaryRes.value?.entities)) {
    combinedRaw.push(...primaryRes.value.entities);
  }
  for (const res of pagedPlRes) {
    if (res.status === 'fulfilled' && Array.isArray(res.value?.entities)) {
      combinedRaw.push(...res.value.entities);
    }
  }
  if (ssrRes.status === 'fulfilled' && Array.isArray(ssrRes.value?.playlist?.playlistList?.entities)) {
    combinedRaw.push(...ssrRes.value.playlist.playlistList.entities);
  }

  const seenPl = new Set<string>();
  const playlists: GaanaCollection[] = [];
  for (const item of combinedRaw) {
    const mapped = mapRawCollection(item, 'playlist');
    const k = (mapped.seokey || mapped.title).toLowerCase();
    if (!seenPl.has(k)) {
      seenPl.add(k);
      playlists.push(mapped);
    }
  }

  return {
    source: 'https://gaana.com/playlist/',
    mode: 'list',
    language: lang,
    category,
    page: startPage,
    pagesFetched: pagesToFetch,
    nextPage: startPage + pagesToFetch,
    count: playlists.length,
    playlists,
  };
}

/**
 * 7. Music Labels (https://gaana.com/music-label)
 */
export async function getMusicLabels(options: { seokey?: string; page?: number; limit?: number } = {}) {
  const seokey = sanitizeSeokey(options.seokey);
  if (seokey) {
    const ssr = await fetchSsrState(`/music-label/${seokey}`).catch(() => null);
    const labelData = ssr?.album?.musicLabelAlbums || {};
    const albums = (labelData.entities || labelData.album || []).map((a: any) =>
      mapRawCollection(a, 'album')
    );
    return {
      source: `https://gaana.com/music-label/${seokey}`,
      mode: 'detail',
      label: {
        seokey,
        title: labelData.entityDescription || seokey.replace(/-/g, ' ').toUpperCase(),
        gaanaUrl: `https://gaana.com/music-label/${seokey}`,
      },
      count: albums.length,
      albums,
    };
  }

  const page = Math.max(0, Number(options.page || 0) || 0);
  const limit = Math.max(1, Math.min(Number(options.limit || 200) || 200, 500));
  let data: any = {};
  try {
    data = await fetchJson<any>(
      `https://apiv2.gaana.com/vendor/get?request_type=web&limit=${page * limit},${limit}`
    );
  } catch {
    data = {};
  }

  if (!Array.isArray(data?.vendor_list) || !data.vendor_list.length) {
    const ssr = await fetchSsrState('/music-label').catch(() => null);
    data = ssr?.misc?.musicLabelList || {};
  }

  const labels = (data?.vendor_list || []).map((v: any) =>
    mapRawCollection(v, 'label')
  );

  return {
    source: 'https://gaana.com/music-label',
    mode: 'list',
    page,
    nextPage: page + 1,
    totalCount: Number(data?.count || labels.length),
    count: labels.length,
    labels,
  };
}

/**
 * 8. Radio (Stations by category OR Live Station)
 */
export async function getRadio(options: { category?: string; seokey?: string } = {}) {
  const seokey = sanitizeSeokey(options.seokey);
  if (seokey) {
    const live = await fetchJson<any>(
      `https://apiv2.gaana.com/web/radio-live/${encodeURIComponent(seokey)}`
    );
    const tracks = await mapTracksWithStreams(live?.tracks || []);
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
    `https://apiv2.gaana.com/home/gaana-radio/${category}?limit=0,500`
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
 * 9. Podcasts (Directory from Gaana Podcast SSR OR Podcast Show Detail)
 */
export async function getPodcasts(options: { seokey?: string } = {}) {
  const seokey = sanitizeSeokey(options.seokey);
  if (seokey) {
    const data = await fetchJson<any>(
      `https://apiv2.gaana.com/podcast/entity/detail?seokey=${encodeURIComponent(seokey)}`
    );
    const info = data?.long_podcast || {};
    const episodes = await mapTracksWithStreams(data?.tracks || data?.episodes || []);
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
 * 10. Full Song Stream Resolver (AES-128-CBC Decryption -> HLS .m3u8)
 */
export async function getTrackStream(options: { seokey: string; quality?: string }) {
  const seokey = sanitizeSeokey(options.seokey);
  if (!seokey) throw new Error('Missing song seokey parameter');

  const quality = (options.quality || 'high').toLowerCase();
  const ssr = await fetchSsrState(`/song/${seokey}`).catch(() => null);
  let rawTrack = ssr?.song?.songDetail?.tracks?.[0] || null;

  // Fallback: fetch songInfo then albumDetail if songDetail SSR missed urls
  if (!rawTrack?.urls) {
    try {
      const info = await fetchJson<any>(
        `https://gaana.com/apiv2?type=songInfo&seokey=${encodeURIComponent(seokey)}`,
        'POST'
      );
      if (info?.albumseokey) {
        const alb = await fetchJson<any>(
          `https://gaana.com/apiv2?type=albumDetail&seokey=${encodeURIComponent(info.albumseokey)}`,
          'POST'
        );
        const match = (alb?.tracks || []).find(
          (t: any) => t.seokey === seokey || String(t.track_id) === String(info.track_id)
        );
        if (match?.urls) rawTrack = match;
      }
      if (!rawTrack && info?.track_id) {
        rawTrack = info;
      }
    } catch {
      // ignore fallback error
    }
  }

  if (!rawTrack) {
    throw new Error(`Track not found for seokey: ${seokey}`);
  }

  const streamUrls = await extractDecryptedStreams(rawTrack.urls);
  const track = mapRawTrack(rawTrack);
  if (streamUrls) {
    track.streamUrls = streamUrls;
    track.streamUrl =
      (quality === 'medium' ? streamUrls.medium : quality === 'auto' ? streamUrls.auto : streamUrls.high) ||
      streamUrls.high ||
      streamUrls.medium ||
      streamUrls.auto;
  }

  return {
    seokey,
    quality,
    playable: Boolean(track.streamUrl),
    streamUrl: track.streamUrl || null,
    streamUrls: streamUrls || null,
    track,
  };
}

/**
 * 11. Search & Song Metadata
 */
export async function searchGaana(options: { q: string; page?: number; pages?: number }) {
  const q = (options.q || '').trim().slice(0, 120);
  if (!q) {
    return { query: '', results: { tracks: [], albums: [], playlists: [], artists: [] } };
  }
  const startPage = Math.max(0, Number(options.page || 0) || 0);
  const pagesToFetch = Math.max(1, Math.min(Number(options.pages || 2) || 2, 10));
  const pageIndices = Array.from({ length: pagesToFetch }, (_, i) => startPage + i);

  const pageResults = await Promise.allSettled(
    pageIndices.map((p) =>
      fetchJson<any>(
        `https://gaana.com/apiv2?type=search&keyword=${encodeURIComponent(q)}&page=${p}`,
        'POST'
      )
    )
  );

  const tracks: any[] = [];
  const albums: GaanaCollection[] = [];
  const playlists: GaanaCollection[] = [];
  const artists: GaanaCollection[] = [];

  const seenTr = new Set<string>();
  const seenAl = new Set<string>();
  const seenPl = new Set<string>();
  const seenAr = new Set<string>();

  for (const res of pageResults) {
    if (res.status !== 'fulfilled') continue;
    const groups = res.value?.gr || [];
    const extract = (typeName: string) => {
      const grp = groups.find((g: any) => g.ty === typeName);
      return grp?.gd || [];
    };
    const mix = extract('Mix');

    const rawTracks = extract('Track').length ? extract('Track') : mix.filter((x: any) => x.ty === 'Track');
    for (let i = 0; i < rawTracks.length; i++) {
      const g = rawTracks[i];
      const key = String(g.seo || g.id || g.ti || '').toLowerCase();
      if (key && !seenTr.has(key)) {
        seenTr.add(key);
        tracks.push({
          id: String(g.id || g.iid || tracks.length),
          seokey: g.seo || '',
          title: g.ti || '',
          artists: g.sti || '',
          artwork: fixArtworkUrl(g.aw),
          language: g.lang || undefined,
          gaanaUrl: g.seo ? `https://gaana.com/song/${g.seo}` : 'https://gaana.com/songs',
        });
      }
    }

    const rawAlbums = extract('Album').length ? extract('Album') : mix.filter((x: any) => x.ty === 'Album');
    for (const g of rawAlbums) {
      const mapped = mapRawCollection({ id: g.id, seokey: g.seo, name: g.ti, subText: g.sti, artwork: g.aw, language: g.lang }, 'album');
      const key = (mapped.seokey || mapped.title).toLowerCase();
      if (key && !seenAl.has(key)) {
        seenAl.add(key);
        albums.push(mapped);
      }
    }

    const rawPlaylists = extract('Playlist').length ? extract('Playlist') : mix.filter((x: any) => x.ty === 'Playlist');
    for (const g of rawPlaylists) {
      const mapped = mapRawCollection({ id: g.id, seokey: g.seo, name: g.ti, subText: g.sti, artwork: g.aw, language: g.lang }, 'playlist');
      const key = (mapped.seokey || mapped.title).toLowerCase();
      if (key && !seenPl.has(key)) {
        seenPl.add(key);
        playlists.push(mapped);
      }
    }

    const rawArtists = extract('Artist').length ? extract('Artist') : mix.filter((x: any) => x.ty === 'Artist');
    for (const g of rawArtists) {
      const mapped = mapRawCollection({ id: g.id, seokey: g.seo, name: g.ti, subText: g.sti, artwork: g.aw, language: g.lang }, 'artist');
      const key = (mapped.seokey || mapped.title).toLowerCase();
      if (key && !seenAr.has(key)) {
        seenAr.add(key);
        artists.push(mapped);
      }
    }
  }

  return {
    query: q,
    page: startPage,
    nextPage: startPage + pagesToFetch,
    results: { tracks, albums, playlists, artists },
  };
}

export async function getSongInfo(options: { seokey: string }) {
  const seokey = sanitizeSeokey(options.seokey);
  if (!seokey) throw new Error('Missing song seokey parameter');

  const [infoRes, streamRes] = await Promise.allSettled([
    fetchJson<any>(
      `https://gaana.com/apiv2?type=songInfo&seokey=${encodeURIComponent(seokey)}`,
      'POST'
    ),
    getTrackStream({ seokey, quality: 'high' }),
  ]);

  const data = infoRes.status === 'fulfilled' ? infoRes.value : {};
  const streamData = streamRes.status === 'fulfilled' ? streamRes.value : null;

  const track = streamData?.track?.title ? streamData.track : mapRawTrack(data);
  if (streamData?.streamUrls && !track.streamUrls) {
    track.streamUrls = streamData.streamUrls;
    track.streamUrl = streamData.streamUrl || undefined;
  }

  return {
    track,
    playable: Boolean(track.streamUrl),
    streamUrl: track.streamUrl || null,
    streamUrls: track.streamUrls || null,
    rawMeta: {
      albumId: data?.album_id,
      trackId: data?.track_id || track.id,
      releaseDate: data?.release_date,
      popularity: data?.popularity,
      parentalWarning: data?.parental_warning,
    },
  };
}

/**
 * Unified Web Fetch Router (Cloudflare Workers, Cloudflare Pages Functions, and Express)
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
          '/api/new-releases?lang=Tamil',
          '/api/old-songs?lang=Tamil',
          '/api/moods-genres?seokey=',
          '/api/genres?seokey=',
          '/api/albums?lang=Tamil&seokey=',
          '/api/artists?lang=All&page=0&seokey=',
          '/api/playlists?lang=Tamil&category=top-charts&seokey=',
          '/api/music-labels?page=0&seokey=',
          '/api/radio?category=popular&seokey=',
          '/api/podcasts?seokey=',
          '/api/stream?seokey=tum-hi-ho&quality=high',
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
    } else if (path === '/api/new-songs' || path === '/api/new-releases') {
      payload = await getNewSongs({
        lang: params.get('lang') || 'Tamil',
        country: params.get('country') || 'in',
        page: params.get('page') ? Number(params.get('page')) : undefined,
        pages: params.get('pages') ? Number(params.get('pages')) : undefined,
      });
    } else if (path === '/api/old-songs') {
      payload = await getOldSongs({
        lang: params.get('lang') || 'Hindi',
        page: params.get('page') ? Number(params.get('page')) : undefined,
        pages: params.get('pages') ? Number(params.get('pages')) : undefined,
      });
    } else if (path === '/api/moods-genres' || path === '/api/genres') {
      payload = await getMoodsAndGenres({
        seokey: params.get('seokey') || undefined,
        limit: Number(params.get('limit') || 500),
      });
    } else if (path === '/api/albums') {
      payload = await getAlbums({
        lang: params.get('lang') || 'All',
        country: params.get('country') || 'in',
        page: params.get('page') ? Number(params.get('page')) : undefined,
        pages: params.get('pages') ? Number(params.get('pages')) : undefined,
        seokey: params.get('seokey') || undefined,
      });
    } else if (path === '/api/artists') {
      payload = await getTopArtists({
        lang: params.get('lang') || 'All',
        country: params.get('country') || 'in',
        page: Number(params.get('page') || 0),
        pages: params.get('pages') ? Number(params.get('pages')) : undefined,
        seokey: params.get('seokey') || undefined,
      });
    } else if (path === '/api/playlists') {
      payload = await getPlaylists({
        lang: params.get('lang') || 'All',
        category: params.get('category') || 'top-charts',
        page: params.get('page') ? Number(params.get('page')) : undefined,
        pages: params.get('pages') ? Number(params.get('pages')) : undefined,
        seokey: params.get('seokey') || undefined,
      });
    } else if (path === '/api/music-labels') {
      payload = await getMusicLabels({
        seokey: params.get('seokey') || undefined,
        page: Number(params.get('page') || 0),
        limit: params.get('limit') ? Number(params.get('limit')) : undefined,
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
    } else if (path === '/api/stream') {
      payload = await getTrackStream({
        seokey: params.get('seokey') || '',
        quality: params.get('quality') || 'high',
      });
    } else if (path === '/api/song') {
      payload = await getSongInfo({
        seokey: params.get('seokey') || '',
      });
    } else if (path === '/api/search') {
      payload = await searchGaana({
        q: params.get('q') || '',
        page: Number(params.get('page') || 0),
        pages: params.get('pages') ? Number(params.get('pages')) : undefined,
      });
    } else {
      return new Response(
        JSON.stringify({ ok: false, error: `Unknown endpoint: ${path}` }),
        { status: 404, headers: corsHeaders }
      );
    }

    return new Response(
      JSON.stringify(
        {
          ok: true,
          timestamp: new Date().toISOString(),
          ...(payload && typeof payload === 'object' ? payload : { data: payload }),
        },
        null,
        2
      ),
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
