import { useEffect, useState, lazy, Suspense } from 'react';
import { Home as HomeIcon, CalendarDays, Map, Wallet as WalletIcon, Menu, Undo2, WifiOff, Cloud, CloudOff, Loader2, ChevronRight } from 'lucide-react';
import { useStore, useTrip } from './store';
import Home from './pages/Home';
import Itinerary from './pages/Itinerary';
import Wallet from './pages/Wallet';
import More, { Assistant, Budget, Checklist, Emergency, Food, Journal, Shopping, Tips } from './pages/More';
import Settings from './pages/Settings';

const Explore = lazy(() => import('./pages/Explore'));

const NAV = [
  { k: 'home', he: 'בית', icon: HomeIcon },
  { k: 'itinerary', he: 'לו״ז', icon: CalendarDays },
  { k: 'explore', he: 'מפה וגילוי', icon: Map },
  { k: 'wallet', he: 'הזמנות', icon: WalletIcon },
  { k: 'more', he: 'עוד', icon: Menu },
];
const SUB: Record<string, () => React.ReactElement> = { checklist: Checklist, food: Food, budget: Budget, shopping: Shopping, tips: Tips, emergency: Emergency, journal: Journal, assistant: Assistant, setup: Settings };

function useHash() {
  const [h, setH] = useState(() => location.hash.slice(1) || 'home');
  useEffect(() => { const f = () => { setH(location.hash.slice(1) || 'home'); window.scrollTo(0, 0); }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  return h;
}

export default function App() {
  const { ready, init, settings } = useStore();
  useEffect(() => { init(); }, [init]);
  useEffect(() => { document.documentElement.classList.toggle('dark', settings.dark); }, [settings.dark]);
  if (!ready) return <Splash />;
  return <Shell />;
}

function Splash() {
  return <div className="grid min-h-dvh place-items-center bg-forest text-cream"><div className="text-center"><p className="font-serif text-3xl italic">Madrid &amp; Toledo</p><Loader2 className="mx-auto mt-4 animate-spin text-gold" /></div></div>;
}

function Shell() {
  const route = useHash();
  const trip = useTrip();
  const sync = useStore((s) => s.sync);
  const top = NAV.some((n) => n.k === route) ? route : SUB[route] ? 'more' : 'home';
  const Sub = SUB[route];
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => { const on = () => setOnline(true), off = () => setOnline(false); addEventListener('online', on); addEventListener('offline', off); return () => { removeEventListener('online', on); removeEventListener('offline', off); }; }, []);

  return (
    <div className="min-h-dvh md:flex">
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-forest p-5 text-cream md:flex">
        <p className="font-serif text-2xl italic leading-tight">{trip.name.split('—')[0]}</p>
        <p className="mt-1 text-sm text-gold">{trip.subtitle}</p>
        <nav className="mt-8 space-y-1">
          {NAV.map((n) => <a key={n.k} href={`#${n.k}`} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${top === n.k ? 'bg-white/12 text-gold' : 'text-cream/80 hover:bg-white/5'}`}><n.icon size={20} /> {n.he}</a>)}
        </nav>
        <div className="mt-auto text-xs text-cream/60"><SyncBadge sync={sync} online={online} /></div>
      </aside>

      <main className="mx-auto w-full max-w-2xl px-4 pt-4 pb-[calc(96px+env(safe-area-inset-bottom))] md:pb-10">
        {import.meta.env.VITE_DEMO && <div className="mb-3 rounded-2xl bg-gold/20 px-3 py-2 text-xs text-[#5c4520]">גרסת דמו: שינויים נשמרים רק בדפדפן הזה. המדריך האישי, Madrid Mate, הסנכרון, אריחי המפה וההורדות פעילים רק באפליקציה האמיתית.</div>}
        {(!online || route !== 'home') && (
          <div className="mb-2 flex items-center justify-between pt-[env(safe-area-inset-top)] text-xs text-charcoal/55 md:hidden dark:text-cream/55">
            {route in SUB ? <a href="#more" className="flex items-center gap-1 py-1 text-sm text-forest dark:text-gold"><ChevronRight size={16} /> עוד</a> : <span />}
            <SyncBadge sync={sync} online={online} />
          </div>
        )}
        {route in SUB ? <Sub /> : top === 'itinerary' ? <Itinerary /> : top === 'explore' ? <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-forest/10" />}><Explore /></Suspense> : top === 'wallet' ? <Wallet /> : top === 'more' ? <More /> : <Home />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-[800] border-t border-black/5 bg-cream/95 pb-safe backdrop-blur md:hidden dark:border-white/10 dark:bg-[#0f1714]/95">
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.map((n) => (
            <a key={n.k} href={`#${n.k}`} className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] ${top === n.k ? 'font-semibold text-forest dark:text-gold' : 'text-charcoal/55 dark:text-cream/55'}`}>
              <n.icon size={22} strokeWidth={top === n.k ? 2.4 : 1.8} />{n.he}
            </a>
          ))}
        </div>
      </nav>
      <Toast />
    </div>
  );
}

function SyncBadge({ sync, online }: { sync: string; online: boolean }) {
  if (!online) return <span className="flex items-center gap-1 text-burgundy"><WifiOff size={13} /> אופליין – הכול נשמר במכשיר</span>;
  if (sync === 'local') return <a href="#setup" className="flex items-center gap-1"><CloudOff size={13} /> מצב מקומי</a>;
  if (sync === 'error') return <a href="#setup" className="flex items-center gap-1 text-burgundy"><CloudOff size={13} /> שגיאת סנכרון</a>;
  return <span className="flex items-center gap-1">{sync === 'syncing' ? <Loader2 size={13} className="animate-spin" /> : <Cloud size={13} />} {sync === 'syncing' ? 'מסנכרן' : 'מסונכרן'}</span>;
}

function Toast() {
  const toast = useStore((s) => s.toast);
  const setToast = useStore((s) => s.setToast);
  const undo = useStore((s) => s.undoLast);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(), 4500); return () => clearTimeout(t); }, [toast, setToast]);
  if (!toast) return null;
  return (
    <div key={toast.at} className="fade-up fixed inset-x-4 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[3000] mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-charcoal px-4 py-3 text-cream shadow-2xl md:bottom-6">
      <span className="flex-1 text-sm">{toast.text}</span>
      {toast.undo && <button className="flex items-center gap-1 text-sm font-semibold text-gold" onClick={undo}><Undo2 size={15} /> ביטול</button>}
    </div>
  );
}
