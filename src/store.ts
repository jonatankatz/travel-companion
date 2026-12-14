import { create } from 'zustand';
import { get as idbGet, set as idbSet } from 'idb-keyval';
import type { Trip } from './types';
import { madridTrip } from './seed/madrid';

export type SyncState = 'local' | 'syncing' | 'synced' | 'error' | 'offline';

interface Settings { passcode: string; cloud: boolean; dark: boolean; deviceName: string }

interface S {
  ready: boolean;
  trips: Record<string, Trip>;
  activeId: string;
  undo: Trip[];
  settings: Settings;
  sync: SyncState;
  syncMsg?: string;
  toast?: { text: string; undo?: boolean; at: number };
  init: () => Promise<void>;
  update: (fn: (t: Trip) => void, toast?: string) => void;
  undoLast: () => void;
  setToast: (text?: string, undo?: boolean) => void;
  setSettings: (p: Partial<Settings>) => void;
  addTrip: (t: Trip) => void;
  removeTrip: (id: string) => void;
  setActive: (id: string) => void;
  replaceTrip: (t: Trip) => void;
  pull: () => Promise<void>;
}

const KEY = 'trip-app-state-v1';
const uid = () => Math.random().toString(36).slice(2, 10);
export const newId = (p: string) => `${p}-${uid()}`;

let pushTimer: ReturnType<typeof setTimeout> | undefined;

export const useStore = create<S>((set, get) => {
  const save = () => {
    const { trips, activeId, settings } = get();
    idbSet(KEY, { trips, activeId, settings }).catch(() => {});
  };
  const schedulePush = () => {
    if (!get().settings.cloud) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(push, 1500);
  };
  const push = async () => {
    const { trips, activeId, settings } = get();
    const trip = trips[activeId];
    if (!trip || !settings.cloud) return;
    if (!navigator.onLine) return set({ sync: 'offline' });
    set({ sync: 'syncing' });
    try {
      const r = await fetch(`/api/trip?id=${encodeURIComponent(trip.id)}`, {
        method: 'PUT', headers: { 'content-type': 'application/json', 'x-trip-passcode': settings.passcode }, body: JSON.stringify(trip),
      });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? `HTTP ${r.status}`);
      set({ sync: 'synced', syncMsg: undefined });
    } catch (e) {
      set({ sync: 'error', syncMsg: String((e as Error).message) });
    }
  };

  return {
    ready: false,
    trips: {},
    activeId: '',
    undo: [],
    settings: { passcode: '', cloud: false, dark: false, deviceName: '' },
    sync: 'local',
    async init() {
      let data: { trips: Record<string, Trip>; activeId: string; settings: Settings } | undefined;
      let timedOut = false;
      try {
        data = await Promise.race([
          idbGet(KEY),
          new Promise<undefined>((r) => setTimeout(() => { timedOut = true; r(undefined); }, 4000)),
        ]);
      } catch { /* storage unavailable */ }
      if (!data || !Object.keys(data.trips ?? {}).length) {
        const t = madridTrip();
        data = { trips: { [t.id]: t }, activeId: t.id, settings: get().settings };
      }
      set({ ready: true, trips: data.trips, activeId: data.activeId, settings: { ...get().settings, ...data.settings }, sync: data.settings?.cloud ? 'syncing' : 'local' });
      if (!timedOut) save(); // never overwrite saved data if storage was just slow
      if (get().settings.cloud) get().pull();
      window.addEventListener('online', () => get().settings.cloud && get().pull());
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && get().settings.cloud && get().pull());
    },
    update(fn, toast) {
      const { trips, activeId, undo } = get();
      const cur = trips[activeId];
      const next = structuredClone(cur);
      fn(next);
      next.updatedAt = new Date().toISOString();
      set({ trips: { ...trips, [activeId]: next }, undo: [...undo.slice(-29), cur], toast: toast ? { text: toast, undo: true, at: Date.now() } : get().toast });
      save();
      schedulePush();
    },
    undoLast() {
      const { undo, trips } = get();
      const prev = undo[undo.length - 1];
      if (!prev) return;
      set({ trips: { ...trips, [prev.id]: { ...prev, updatedAt: new Date().toISOString() } }, undo: undo.slice(0, -1), toast: { text: 'השינוי בוטל', at: Date.now() } });
      save(); schedulePush();
    },
    setToast(text, undo) { set({ toast: text ? { text, undo, at: Date.now() } : undefined }); },
    setSettings(p) {
      set({ settings: { ...get().settings, ...p } });
      save();
      if (p.cloud || p.passcode) get().pull();
      if (p.cloud === false) set({ sync: 'local' });
    },
    addTrip(t) { set({ trips: { ...get().trips, [t.id]: t }, activeId: t.id }); save(); schedulePush(); },
    removeTrip(id) {
      const trips = { ...get().trips }; delete trips[id];
      const ids = Object.keys(trips);
      if (!ids.length) { const t = madridTrip(); trips[t.id] = t; ids.push(t.id); }
      set({ trips, activeId: ids[0] }); save();
    },
    setActive(id) { set({ activeId: id, undo: [] }); save(); if (get().settings.cloud) get().pull(); },
    replaceTrip(t) { set({ trips: { ...get().trips, [t.id]: t }, activeId: t.id }); save(); schedulePush(); },
    async pull() {
      const { trips, activeId, settings } = get();
      const local = trips[activeId];
      if (!settings.cloud || !local) return;
      if (!navigator.onLine) return set({ sync: 'offline' });
      set({ sync: 'syncing' });
      try {
        const r = await fetch(`/api/trip?id=${encodeURIComponent(local.id)}`, { headers: { 'x-trip-passcode': settings.passcode } });
        if (r.status === 404) { await push(); return; }
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? `HTTP ${r.status}`);
        const remote = (await r.json()) as Trip;
        if (remote.updatedAt > local.updatedAt) { set({ trips: { ...get().trips, [remote.id]: remote } }); save(); set({ sync: 'synced' }); }
        else if (remote.updatedAt < local.updatedAt) await push();
        else set({ sync: 'synced' });
      } catch (e) {
        set({ sync: 'error', syncMsg: String((e as Error).message) });
      }
    },
  };
});

export const useTrip = () => useStore((s) => s.trips[s.activeId]);
