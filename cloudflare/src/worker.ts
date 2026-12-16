import { handleGaanaApiRequest } from './gaana';

export interface Env {
  CACHE_TTL_SECONDS?: string;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

/**
 * Cloudflare Worker Entrypoint
 * Deploy: npx wrangler deploy -c wrangler.worker.toml
 */
export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: WorkerExecutionContext
  ): Promise<Response> {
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
          hit.headers.set('X-Edge-Cache', 'HIT');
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
      headers.set('X-Edge-Cache', 'MISS');

      if (edgeCache) {
        try {
          const cacheCopy = new Response(bodyText, { status: 200, headers });
          ctx.waitUntil(edgeCache.put(cacheKey, cacheCopy));
        } catch {
          // Ignore cache write errors
        }
      }

      return new Response(bodyText, { status: 200, headers });
    }

    return response;
  },
};
