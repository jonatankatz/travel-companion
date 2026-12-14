import { useStore } from '../store';

export interface AiResult { text: string; sources: { url: string; title: string }[]; at: string }

export async function askAI(body: Record<string, unknown>): Promise<AiResult> {
  const { settings } = useStore.getState();
  if (!navigator.onLine) throw new Error('אין חיבור לאינטרנט');
  const r = await fetch('/api/guide', { method: 'POST', headers: { 'content-type': 'application/json', 'x-trip-passcode': settings.passcode }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({ error: `HTTP ${r.status}` }));
  if (!r.ok) throw new Error(data.error ?? `HTTP ${r.status}`);
  return data;
}
