import { json } from './_lib.js';

// Public, browser-visible settings read at runtime (no rebuild needed when they change).
export function GET() {
  const carto = process.env.VITE_CARTO_KEY || process.env.CARTO_KEY || '';
  return new Response(JSON.stringify({ cartoKey: carto }), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=300' } });
}
void json;
