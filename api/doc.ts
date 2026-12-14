import { guard, json, redis, safeId } from './_lib.js';

const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
const MAX = 4 * 1024 * 1024;

export async function GET(req: Request) {
  const g = guard(req); if (g) return g;
  const db = redis(); if (!db) return json({ error: 'no db' }, 503);
  const id = safeId(new URL(req.url).searchParams.get('id')); if (!id) return json({ error: 'bad id' }, 400);
  const rec = await db.get<{ type: string; b64: string }>(`doc:${id}`);
  if (!rec) return json({ error: 'not found' }, 404);
  return new Response(Buffer.from(rec.b64, 'base64'), { headers: { 'content-type': rec.type, 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' } });
}

export async function PUT(req: Request) {
  const g = guard(req); if (g) return g;
  const db = redis(); if (!db) return json({ error: 'no db' }, 503);
  const id = safeId(new URL(req.url).searchParams.get('id')); if (!id) return json({ error: 'bad id' }, 400);
  const type = (req.headers.get('content-type') ?? '').split(';')[0];
  if (!ALLOWED.includes(type)) return json({ error: 'סוג קובץ לא נתמך' }, 415);
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length > MAX) return json({ error: 'קובץ גדול מדי (עד 4MB)' }, 413);
  await db.set(`doc:${id}`, { type, b64: buf.toString('base64') });
  return json({ ok: true });
}

export async function DELETE(req: Request) {
  const g = guard(req); if (g) return g;
  const db = redis(); if (!db) return json({ error: 'no db' }, 503);
  const id = safeId(new URL(req.url).searchParams.get('id')); if (!id) return json({ error: 'bad id' }, 400);
  await db.del(`doc:${id}`);
  return json({ ok: true });
}
