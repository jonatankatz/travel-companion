import { useState } from 'react';
import { Sparkles, LocateFixed } from 'lucide-react';
import { Guide } from './Guide';

/** "Where am I?" – gets GPS position on tap and opens the AI guide for the nearest landmark. */
export function HereGuide({ className = '' }: { className?: string }) {
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const go = () => {
    setErr(''); setBusy(true);
    if (!navigator.geolocation) { setErr('המכשיר לא תומך במיקום'); setBusy(false); return; }
    navigator.geolocation.getCurrentPosition(
      (p) => { setBusy(false); setPos({ lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) }); },
      () => { setBusy(false); setErr('לא התקבלה הרשאת מיקום. אפשר לפתוח את המדריך מתוך פעילות בלו״ז.'); },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };
  return (
    <>
      <button onClick={go} disabled={busy} className={`flex w-full items-center gap-3 rounded-3xl bg-gradient-to-l from-burgundy to-[#5a2130] p-4 text-start text-cream shadow-lg active:scale-[.99] ${className}`}>
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-white/15">{busy ? <LocateFixed className="animate-pulse" /> : <Sparkles />}</span>
        <span className="min-w-0">
          <span className="block font-semibold">איפה אני? ספר לי על המקום</span>
          <span className="block text-sm text-cream/75">המדריך האישי מזהה איפה אתם ומסביר על האתר הקרוב</span>
        </span>
      </button>
      {err && <p className="mt-1 px-2 text-xs text-burgundy">{err}</p>}
      {pos && <Guide lat={pos.lat} lng={pos.lng} onClose={() => setPos(null)} />}
    </>
  );
}
