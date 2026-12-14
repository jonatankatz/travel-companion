import { guard, json, redis, safeId } from './_lib.js';

export async function GET(req: Request) {
  const g = guard(req); if (g) return g;
  const db = redis(); if (!db) return json({ error: 'מסד הנתונים לא מחובר (Upstash Redis)' }, 503);
  const id = safeId(new URL(req.url).searchParams.get('id'));
  if (!id) return json({ error: 'bad id' }, 400);
  const trip = await db.get(`trip:${id}`);
  if (!trip) return json({ error: 'not found' }, 404);
  return json(trip);
}

export async function PUT(req: Request) {
  const g = guard(req); if (g) return g;
  const db = redis(); if (!db) return json({ error: 'מסד הנתונים לא מחובר (Upstash Redis)' }, 503);
  const id = safeId(new URL(req.url).searchParams.get('id'));
  if (!id) return json({ error: 'bad id' }, 400);
  const body = await req.json().catch(() => null);
  if (!body || body.id !== id || typeof body.updatedAt !== 'string') return json({ error: 'bad body' }, 400);
  const cur = (await db.get<{ updatedAt: string }>(`trip:${id}`)) ?? null;
  if (cur && cur.updatedAt > body.updatedAt) return json({ error: 'stale', remote: cur.updatedAt }, 409);
  await db.set(`trip:${id}`, body);
  // keep a few backups
  await db.lpush(`trip-backups:${id}`, JSON.stringify(body));
  await db.ltrim(`trip-backups:${id}`, 0, 9);
  return json({ ok: true });
}
