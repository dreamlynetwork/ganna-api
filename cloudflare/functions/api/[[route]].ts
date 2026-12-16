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
    const cached = await edgeCache.match(cacheKey);
    if (cached) {
      const hit = new Response(cached.body, cached);
      hit.headers.set('X-Pages-Cache', 'HIT');
      return hit;
    }
  }

  const response = await handleGaanaApiRequest(request);

  if (request.method === 'GET' && response.status === 200 && edgeCache) {
    const ttl = Math.max(60, Number(env?.CACHE_TTL_SECONDS || 300));
    const toCache = new Response(response.clone().body, response);
    toCache.headers.set('Cache-Control', `public, max-age=${ttl}, s-maxage=${ttl * 2}`);
    toCache.headers.set('X-Pages-Cache', 'MISS');
    context.waitUntil(edgeCache.put(cacheKey, toCache.clone()));
    return toCache;
  }

  return response;
}
