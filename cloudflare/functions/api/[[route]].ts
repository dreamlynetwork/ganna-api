import { handleGaanaApiRequest } from '../../src/gaana';

interface PagesContext {
  request: Request;
  env: {
    CACHE_TTL_SECONDS?: string;
  };
  waitUntil(promise: Promise<unknown>): void;
}

/**
 * Cloudflare Pages Functions Catch-All Handler
 * Route: /api/*
 * Deploy: npx wrangler pages deploy public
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
      // Proceed without cache if unavailable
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
        // Ignore cache write errors on pages.dev
      }
    }

    return new Response(bodyText, { status: 200, headers });
  }

  return response;
}
