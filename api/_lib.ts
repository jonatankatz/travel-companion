import { Redis } from '@upstash/redis';

export function redis(): Redis | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });

/** Shared-passcode check. Constant-time-ish compare. */
export function authorized(req: Request): boolean {
  const expected = process.env.TRIP_PASSCODE;
  if (!expected) return false;
  const got = req.headers.get('x-trip-passcode') ?? '';
  if (got.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

export function guard(req: Request): Response | null {
  if (!process.env.TRIP_PASSCODE) return json({ error: 'TRIP_PASSCODE לא הוגדר בשרת' }, 503);
  if (!authorized(req)) return json({ error: 'קוד גישה שגוי' }, 401);
  return null;
}

export const safeId = (s: string | null) => (s && /^[\w.-]{1,80}$/.test(s) ? s : null);
