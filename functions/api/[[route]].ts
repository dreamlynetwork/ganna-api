import { handleGaanaApiRequest } from '../../src/api/gaanaCore';

interface PagesContext {
  request: Request;
  env: {
    CACHE_TTL_SECONDS?: string;
  };
  waitUntil(promise: Promise<unknown>): void;
}

/**
 * Root Cloudflare Pages Functions Catch-All Handler
 * Automatically activated when deploying this repository to Cloudflare Pages
 * with build command `npm run build` and output directory `dist`.
 */
export async function onRequest(context: PagesContext): Promise<Response> {
  const { request, env } = context;

  if (request.method === 'OPTIONS') {
    return handleGaanaApiRequest(request);
  }

  const cacheStorage = (globalThis as unknown as { caches?: { default?: Cache } }).caches;
  const edgeCache = cacheStorage?.default;
  const cacheKey = new Request(request.url, { method: 'GET' });

  if (request.method === 'GET' && edgeCache) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) {
        const hit = new Response(cached.body, cached);
        hit.headers.set('X-Pages-Cache', 'HIT');
        return hit;
      }
    } catch {
      // Proceed to origin fetch if Edge Cache lookup is unavailable
    }
  }

  const response = await handleGaanaApiRequest(request);

  if (request.method === 'GET' && response.status === 200) {
    const ttl = Math.max(60, Number(env?.CACHE_TTL_SECONDS || 300));
    const bodyText = await response.text();
    const headers = new Headers(response.headers);
    headers.set('Cache-Control', `public, max-age=${ttl}, s-maxage=${ttl * 2}`);
    headers.set('X-Pages-Cache', 'MISS');

    if (edgeCache) {
      try {
        const cacheCopy = new Response(bodyText, { status: 200, headers });
        context.waitUntil(edgeCache.put(cacheKey, cacheCopy));
      } catch {
        // Ignore cache write errors on preview domains
      }
    }

    return new Response(bodyText, { status: 200, headers });
  }

  return response;
}
