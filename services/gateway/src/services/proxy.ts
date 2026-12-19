import { AppError } from '@flickr/shared';

export interface ProxyOptions {
  timeoutMs: number;
  fetchFn?: typeof fetch;
}

const FORWARDED_RESPONSE_HEADERS = [
  'content-type',
  'cache-control',
  'x-media-cache',
  'content-length',
  'content-disposition',
] as const;

/**
 * Forward a GET request to an upstream service and stream the response back.
 * Network failures and timeouts become clean 502/504 AppErrors.
 */
export async function proxyGet(targetUrl: string, options: ProxyOptions): Promise<Response> {
  const fetchFn = options.fetchFn ?? fetch;
  const timeoutSignal = AbortSignal.timeout(options.timeoutMs);

  let upstream: Response;
  try {
    upstream = await fetchFn(targetUrl, {
      signal: timeoutSignal,
      headers: { Accept: '*/*' },
    });
  } catch (error) {
    if (timeoutSignal.aborted) {
      throw new AppError(504, 'UPSTREAM_TIMEOUT', 'Upstream service did not respond in time', { cause: error });
    }
    throw new AppError(502, 'BAD_GATEWAY', 'Upstream service is unavailable', { cause: error });
  }

  const headers = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set('X-Content-Type-Options', 'nosniff');

  const body = Buffer.from(await upstream.arrayBuffer());
  return new Response(body, { status: upstream.status, headers });
}
