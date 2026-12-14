// Document file storage: IndexedDB locally, mirrored to the cloud (private, passcode-protected) when sync is on.
import { createStore, get, set, del } from 'idb-keyval';
import { useStore } from '../store';

const files = createStore('trip-docs', 'files');
export const MAX_BYTES = 4 * 1024 * 1024; // Vercel request limit is ~4.5MB
export const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

export async function saveFile(id: string, blob: Blob) {
  await set(id, blob, files);
  const { settings } = useStore.getState();
  if (settings.cloud && navigator.onLine) {
    try {
      await fetch(`/api/doc?id=${encodeURIComponent(id)}`, { method: 'PUT', headers: { 'content-type': blob.type, 'x-trip-passcode': settings.passcode }, body: blob });
      return 'cloud';
    } catch { return 'local'; }
  }
  return 'local';
}

export async function loadFile(id: string): Promise<Blob | undefined> {
  const local = await get<Blob>(id, files).catch(() => undefined);
  if (local) return local;
  const { settings } = useStore.getState();
  if (!settings.cloud) return undefined;
  const r = await fetch(`/api/doc?id=${encodeURIComponent(id)}`, { headers: { 'x-trip-passcode': settings.passcode } });
  if (!r.ok) return undefined;
  const blob = await r.blob();
  await set(id, blob, files).catch(() => {});
  return blob;
}

export async function deleteFile(id: string) {
  await del(id, files).catch(() => {});
  const { settings } = useStore.getState();
  if (settings.cloud) fetch(`/api/doc?id=${encodeURIComponent(id)}`, { method: 'DELETE', headers: { 'x-trip-passcode': settings.passcode } }).catch(() => {});
}

export async function isLocal(id: string) { return !!(await get(id, files).catch(() => undefined)); }
