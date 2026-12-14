import { useState } from 'react';
import { Pause, Play, Send, Sparkles, Square, RefreshCw } from 'lucide-react';
import { useStore, useTrip } from '../store';
import { askAI } from '../lib/ai';
import { Markdown, Sheet, speak } from './ui';

type Len = 'quick' | 'standard' | 'deep';
const LENS: { k: Len; he: string }[] = [{ k: 'quick', he: 'קצר · 30 שנ׳' }, { k: 'standard', he: 'רגיל · 2 דק׳' }, { k: 'deep', he: 'לעומק · 5 דק׳' }];
const SUGGEST = ['מה הסיפור מאחורי המקום הזה?', 'מה כדאי לחפש כשאנחנו נכנסים?', 'מה הקשר להיסטוריה היהודית?', 'ספר לי שלוש עובדות מעניינות', 'מה יש לידנו שכדאי לראות?'];

export function Guide({ place, lat, lng, onClose }: { place?: string; lat?: number; lng?: number; onClose: () => void }) {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const [len, setLen] = useState<Len>('standard');
  const key = `guide|${place ?? `${lat?.toFixed(3)},${lng?.toFixed(3)}`}|${len}`;
  const cached = trip.ai[key];
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [chat, setChat] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [q, setQ] = useState('');
  const [rate, setRate] = useState(1);
  const [speaking, setSpeaking] = useState(false);

  const run = async (force = false) => {
    if (cached && !force) return;
    setLoading(true); setErr('');
    try {
      const r = await askAI({ mode: 'guide', place, lat, lng, length: len });
      const srcs = r.sources.length ? '\n\n**מקורות:**\n' + r.sources.map((s) => `- [${s.title}](${s.url})`).join('\n') : '';
      update((t) => { t.ai[key] = { text: r.text + (r.text.includes('מקורות') ? '' : srcs), at: r.at }; });
    } catch (e) { setErr((e as Error).message); } finally { setLoading(false); }
  };
  const ask = async (text: string) => {
    if (!text.trim()) return;
    const hist = [...(cached ? [{ role: 'assistant' as const, content: cached.text }] : []), ...chat];
    setChat((c) => [...c, { role: 'user', content: text }]); setQ(''); setLoading(true); setErr('');
    try {
      const r = await askAI({ mode: 'guide', place, lat, lng, question: text, history: hist.length ? [{ role: 'user', content: `ספר לי על ${place ?? 'המקום'}` }, ...hist] : [] });
      setChat((c) => [...c, { role: 'assistant', content: r.text }]);
    } catch (e) { setErr((e as Error).message); } finally { setLoading(false); }
  };
  const play = () => {
    if (speaking && speechSynthesis.paused) { speechSynthesis.resume(); return; }
    if (speaking) { speechSynthesis.pause(); return; }
    if (cached && speak(cached.text, 'he-IL', rate)) setSpeaking(true);
  };
  const stop = () => { speechSynthesis.cancel(); setSpeaking(false); };

  return (
    <Sheet open onClose={() => { stop(); onClose(); }} wide title={<span className="flex items-center gap-2"><Sparkles size={18} className="text-gold" /> המדריך האישי שלי</span>}>
      <p className="mb-3 text-sm text-charcoal/70 dark:text-cream/70">{place ?? 'המקום שלידכם עכשיו'}</p>
      <div className="mb-3 flex gap-2 overflow-x-auto no-scrollbar">
        {LENS.map((l) => (
          <button key={l.k} onClick={() => setLen(l.k)} className={`btn shrink-0 text-sm ${len === l.k ? 'bg-forest text-cream' : 'bg-forest/5 text-forest dark:text-cream'}`}>{l.he}</button>
        ))}
      </div>
      {!cached && !loading && <button className="btn-primary w-full" onClick={() => run()}><Sparkles size={18} /> ספר לי על המקום</button>}
      {loading && !cached && <div className="space-y-2 py-2">{[90, 75, 85, 60].map((w, i) => <div key={i} className="h-4 animate-pulse rounded bg-forest/10" style={{ width: w + '%' }} />)}<p className="text-xs text-charcoal/50">מחפש מקורות וכותב… (עד חצי דקה)</p></div>}
      {err && <div className="my-2 rounded-2xl bg-burgundy/10 p-3 text-sm text-burgundy">{err}{err.includes('הוגדר') || err.includes('קוד') ? ' – ראו "עוד ← הגדרות וסנכרון".' : ''}</div>}
      {cached && (
        <div className="card p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <button className="btn-ghost min-h-9 px-3 text-sm" onClick={play}>{speaking && !speechSynthesis.paused ? <Pause size={16} /> : <Play size={16} />} הקראה</button>
            {speaking && <button className="btn-ghost min-h-9 px-3 text-sm" onClick={stop}><Square size={14} /> עצור</button>}
            <select className="input w-auto py-1 text-sm" value={rate} onChange={(e) => setRate(Number(e.target.value))} aria-label="מהירות">
              {[0.8, 1, 1.2, 1.4].map((r) => <option key={r} value={r}>×{r}</option>)}
            </select>
            <button className="btn-ghost min-h-9 px-3 text-sm ms-auto" onClick={() => run(true)} disabled={loading}><RefreshCw size={14} /> רענון</button>
          </div>
          <Markdown text={cached.text} />
          <p className="mt-3 text-[11px] text-charcoal/50">נוצר ע״י AI עם חיפוש באינטרנט · {new Date(cached.at).toLocaleDateString('he-IL')} · נשמר לשימוש אופליין. כדאי לוודא שעות ומחירים באתר הרשמי.</p>
        </div>
      )}
      {chat.map((m, i) => (
        <div key={i} className={`mt-3 rounded-2xl p-3 text-sm ${m.role === 'user' ? 'ms-10 bg-forest text-cream' : 'me-4 bg-white dark:bg-white/5'}`}>
          {m.role === 'user' ? m.content : <Markdown text={m.content} />}
        </div>
      ))}
      {loading && cached && <p className="mt-3 animate-pulse text-sm text-charcoal/60">חושב…</p>}
      <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar">
        {SUGGEST.map((s) => <button key={s} className="btn shrink-0 border border-forest/15 text-sm" onClick={() => ask(s)} disabled={loading}>{s}</button>)}
      </div>
      <form className="mt-3 flex gap-2 pb-2" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input className="input" placeholder="שאלה על המקום…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-primary px-3" aria-label="שליחה" disabled={loading}><Send size={18} className="rotate-180" /></button>
      </form>
    </Sheet>
  );
}
