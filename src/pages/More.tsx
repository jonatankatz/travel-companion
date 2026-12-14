import { useState } from 'react';
import { BookHeart, Bot, ChevronLeft, Copy, ListChecks, Phone, Plus, Settings as SettingsIcon, ShoppingBag, Trash2, Utensils, Volume2, Wallet, Lightbulb, Navigation, Send, Star, Download } from 'lucide-react';
import { newId, useStore, useTrip } from '../store';
import { CatIcon, Field, Markdown, PageTitle, Section, copy, download, speak } from '../components/ui';
import { dayLabel, nowParts } from '../lib/time';
import { gDir, gSearch } from '../lib/maps';
import { askAI } from '../lib/ai';
import { expensesCsv } from '../lib/export';
import type { Expense, ShoppingItem } from '../types';

export default function More() {
  const items = [
    { href: '#assistant', icon: Bot, he: 'Madrid Mate – עוזר AI', sub: 'מה עכשיו? איך מקצרים את היום?' },
    { href: '#checklist', icon: ListChecks, he: 'צ׳קליסט הכנות' },
    { href: '#food', icon: Utensils, he: 'אוכל ואלרגיות' },
    { href: '#budget', icon: Wallet, he: 'הוצאות ותקציב' },
    { href: '#shopping', icon: ShoppingBag, he: 'רשימת קניות' },
    { href: '#journal', icon: BookHeart, he: 'יומן מסע' },
    { href: '#tips', icon: Lightbulb, he: 'טיפים' },
    { href: '#emergency', icon: Phone, he: 'חירום' },
    { href: '#setup', icon: SettingsIcon, he: 'הגדרות, סנכרון וגיבוי', sub: 'טיולים נוספים, ייצוא וייבוא' },
  ];
  return (
    <div className="fade-up">
      <PageTitle title="עוד" />
      <div className="card mt-4 divide-y divide-black/5 dark:divide-white/5">
        {items.map((i) => (
          <a key={i.href} href={i.href} className="flex items-center gap-3 px-4 py-3.5">
            <span className="grid size-10 place-items-center rounded-2xl bg-forest/8 text-forest dark:text-gold"><i.icon size={19} /></span>
            <span className="flex-1"><span className="block font-medium">{i.he}</span>{i.sub && <span className="text-xs text-charcoal/55 dark:text-cream/55">{i.sub}</span>}</span>
            <ChevronLeft size={18} className="text-charcoal/30" />
          </a>
        ))}
      </div>
    </div>
  );
}

export function Checklist() {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const [text, setText] = useState('');
  const done = trip.checklist.filter((c) => c.done).length;
  return (
    <div className="fade-up">
      <PageTitle title="צ׳קליסט הכנות" sub={`${done} מתוך ${trip.checklist.length} הושלמו`} />
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-forest/10"><div className="h-full bg-gold transition-all" style={{ width: `${(done / Math.max(1, trip.checklist.length)) * 100}%` }} /></div>
      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; update((t) => { t.checklist.unshift({ id: newId('chk'), text: text.trim(), done: false }); }); setText(''); }}>
        <input className="input" placeholder="משימה חדשה…" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn-primary px-3" aria-label="הוספה"><Plus /></button>
      </form>
      <ul className="card mt-4 divide-y divide-black/5 dark:divide-white/5">
        {[...trip.checklist].sort((a, b) => Number(a.done) - Number(b.done)).map((c) => (
          <li key={c.id} className="flex items-center gap-3 px-4 py-2.5">
            <input type="checkbox" className="size-6 shrink-0 accent-forest" checked={c.done} onChange={() => update((t) => { const x = t.checklist.find((y) => y.id === c.id); if (x) x.done = !x.done; })} aria-label={c.text} />
            <input className={`min-w-0 flex-1 bg-transparent py-1 outline-none ${c.done ? 'line-through opacity-50' : ''}`} defaultValue={c.text} onBlur={(e) => e.target.value !== c.text && update((t) => { const x = t.checklist.find((y) => y.id === c.id); if (x) x.text = e.target.value; })} />
            <input type="date" className="w-[7.5rem] bg-transparent text-xs text-charcoal/50" value={c.due ?? ''} onChange={(e) => update((t) => { const x = t.checklist.find((y) => y.id === c.id); if (x) x.due = e.target.value || undefined; })} aria-label="תאריך יעד" />
            <button className="text-charcoal/30" onClick={() => update((t) => { t.checklist = t.checklist.filter((x) => x.id !== c.id); }, 'נמחק')} aria-label="מחיקה"><Trash2 size={16} /></button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Food() {
  const trip = useTrip();
  const [f, setF] = useState<'all' | 'booked' | 'walkin' | 'pending'>('all');
  const food = trip.activities.filter((a) => ['food', 'bakery', 'cocktails', 'market'].includes(a.category)).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const list = food.filter((a) => {
    const r = trip.reservations.find((x) => x.id === a.reservationId);
    return f === 'all' || (f === 'booked' && r?.status === 'confirmed') || (f === 'walkin' && r?.status === 'walk_in') || (f === 'pending' && a.verification === 'pending');
  });
  const chip = (on: boolean) => `btn shrink-0 min-h-9 px-3 text-sm ${on ? 'bg-forest text-cream' : 'bg-white dark:bg-white/5'}`;
  return (
    <div className="fade-up">
      <PageTitle title="אוכל ושתייה" />
      <div className="mt-4 rounded-3xl bg-burgundy p-4 text-cream">
        <p className="text-sm font-semibold text-gold">כרטיס תזונה (פרטי)</p>
        {trip.dietary.map((d) => <p key={d} className="mt-1">{d}</p>)}
      </div>
      {trip.phrases.length > 0 && <Section title="משפטים שימושיים">
        <div className="space-y-2">
          {trip.phrases.map((p) => (
            <div key={p.es} className="card flex items-center gap-2 p-3">
              <div className="min-w-0 flex-1"><p className="font-medium" dir="ltr" style={{ textAlign: 'right' }}>{p.es}</p><p className="text-sm text-charcoal/60 dark:text-cream/60">{p.he}</p></div>
              <button className="grid size-10 place-items-center rounded-full bg-forest/5" onClick={() => speak(p.es, 'es-ES', 0.9)} aria-label="השמעה"><Volume2 size={17} /></button>
              <button className="grid size-10 place-items-center rounded-full bg-forest/5" onClick={async () => useStore.getState().setToast((await copy(p.es)) ? 'הועתק' : 'ההעתקה נכשלה')} aria-label="העתקה"><Copy size={17} /></button>
            </div>
          ))}
        </div>
      </Section>}
      <Section title="מסעדות ואוכל בטיול">
        <div className="mb-2 flex gap-2 overflow-x-auto no-scrollbar">
          <button className={chip(f === 'all')} onClick={() => setF('all')}>הכול</button>
          <button className={chip(f === 'booked')} onClick={() => setF('booked')}>הזמנות מאושרות</button>
          <button className={chip(f === 'walkin')} onClick={() => setF('walkin')}>בלי הזמנה</button>
          <button className={chip(f === 'pending')} onClick={() => setF('pending')}>לאימות</button>
        </div>
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {list.map((a) => (
            <div key={a.id} className="flex items-center gap-3 px-4 py-3">
              <CatIcon c={a.category} size={15} />
              <div className="min-w-0 flex-1"><p className="truncate font-medium">{a.title}</p><p className="text-xs text-charcoal/55 dark:text-cream/55">{dayLabel(a.date).weekday} {a.start}{a.address ? ` · ${a.address}` : ''}</p></div>
              <a className="grid size-9 place-items-center rounded-full bg-forest/5 text-forest dark:text-gold" href={gDir(a.place ?? a.title)} target="_blank" rel="noopener" aria-label="ניווט"><Navigation size={15} /></a>
            </div>
          ))}
        </div>
        <p className="mt-2 px-1 text-xs text-charcoal/50">בכל הזמנה – לציין את האלרגיה לקיווי ולאבוקדו.</p>
      </Section>
    </div>
  );
}

const EXP_CATS = ['טיסות', 'לינה', 'השכרת רכב', 'דלק', 'חניה', 'תחבורה', 'מסעדות', 'קפה ונשנושים', 'אטרקציות', 'שופינג', 'אחר'];
export function Budget() {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const today = nowParts(trip.timezone).date;
  const blank = (): Expense => ({ id: newId('exp'), date: trip.days.some((d) => d.date === today) ? today : trip.startDate, title: '', amount: 0, currency: 'EUR', category: 'מסעדות', payer: e?.payer ?? trip.travelers[0] ?? '', shared: true });
  const [e, setE] = useState<Expense>(() => ({ id: newId('exp'), date: trip.days.some((d) => d.date === today) ? today : trip.startDate, title: '', amount: 0, currency: 'EUR', category: 'מסעדות', payer: trip.travelers[0] ?? '', shared: true }));
  const eur = (x: Expense) => (x.currency === 'EUR' ? x.amount : trip.ilsRate ? x.amount / trip.ilsRate : 0);
  const total = trip.expenses.reduce((s, x) => s + eur(x), 0);
  const byCat = EXP_CATS.map((c) => [c, trip.expenses.filter((x) => x.category === c).reduce((s, x) => s + eur(x), 0)] as const).filter(([, v]) => v > 0);
  const byDay = trip.days.map((d) => [d.date, trip.expenses.filter((x) => x.date === d.date).reduce((s, x) => s + eur(x), 0)] as const);
  const byPayer = trip.travelers.map((p) => [p, trip.expenses.filter((x) => x.payer === p).reduce((s, x) => s + eur(x), 0)] as const);
  // Settle-up: shared expenses are split equally between all travelers.
  const sharedList = trip.expenses.filter((x) => x.shared && trip.travelers.includes(x.payer));
  const n = Math.max(1, trip.travelers.length);
  const net = trip.travelers.map((p) => [p, sharedList.reduce((s, x) => s + (x.payer === p ? eur(x) : 0) - eur(x) / n, 0)] as const);
  const creditor = [...net].sort((a, b) => b[1] - a[1])[0];
  const debtor = [...net].sort((a, b) => a[1] - b[1])[0];
  const ilsMissing = sharedList.some((x) => x.currency === 'ILS') && !trip.ilsRate;
  const max = Math.max(1, ...byDay.map(([, v]) => v), trip.budgetPerDay ?? 0);
  const editing = trip.expenses.some((x) => x.id === e.id);
  return (
    <div className="fade-up">
      <PageTitle title="הוצאות" sub={`סה״כ €${total.toFixed(0)}${trip.ilsRate ? ` · ₪${(total * trip.ilsRate).toFixed(0)}` : ''}`} right={<button className="btn-ghost text-sm" onClick={() => download('expenses.csv', expensesCsv(trip), 'text/csv')}><Download size={16} /> CSV</button>} />
      <form className="card mt-4 space-y-2 p-4" onSubmit={(ev) => { ev.preventDefault(); if (!e.title || !e.amount) return; update((t) => { const i = t.expenses.findIndex((x) => x.id === e.id); if (i >= 0) t.expenses[i] = e; else t.expenses.unshift(e); }, editing ? 'עודכן' : 'נוסף'); setE(blank()); }}>
        <div className="grid grid-cols-[1fr_auto_auto] gap-2">
          <input className="input" placeholder="מה?" value={e.title} onChange={(x) => setE({ ...e, title: x.target.value })} />
          <input className="input w-24" type="number" inputMode="decimal" step="0.01" placeholder="סכום" value={e.amount || ''} onChange={(x) => setE({ ...e, amount: Number(x.target.value) })} />
          <select className="input w-20" value={e.currency} onChange={(x) => setE({ ...e, currency: x.target.value as Expense['currency'] })}><option>EUR</option><option>ILS</option></select>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="shrink-0 text-charcoal/60 dark:text-cream/60">שולם על ידי</span>
          {trip.travelers.map((p) => <button type="button" key={p} onClick={() => setE({ ...e, payer: p })} className={`btn min-h-9 flex-1 px-3 text-sm ${e.payer === p ? 'bg-forest text-cream' : 'bg-forest/5'}`}>{p}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select className="input" value={e.category} onChange={(x) => setE({ ...e, category: x.target.value })}>{EXP_CATS.map((c) => <option key={c}>{c}</option>)}</select>
          <select className="input" value={e.date} onChange={(x) => setE({ ...e, date: x.target.value })}>{trip.days.map((d) => <option key={d.date} value={d.date}>{dayLabel(d.date).short}</option>)}<option value="before">לפני הטיול</option></select>
        </div>
        <div className="grid grid-cols-2 rounded-xl bg-forest/5 p-1 text-sm dark:bg-white/5">
          <button type="button" className={`rounded-lg py-2 ${e.shared ? 'bg-white font-medium shadow dark:bg-white/10' : 'text-charcoal/60'}`} onClick={() => setE({ ...e, shared: true })}>משותף (חצי-חצי)</button>
          <button type="button" className={`rounded-lg py-2 ${!e.shared ? 'bg-white font-medium shadow dark:bg-white/10' : 'text-charcoal/60'}`} onClick={() => setE({ ...e, shared: false })}>אישי של {e.payer}</button>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5 accent-forest" checked={!!e.prepaid} onChange={(x) => setE({ ...e, prepaid: x.target.checked })} /> שולם מראש</label>
        <div className="flex gap-2"><button className="btn-primary flex-1">{editing ? 'עדכון' : 'הוספה'}</button>{editing && <button type="button" className="btn-ghost" onClick={() => setE(blank())}>ביטול</button>}</div>
      </form>

      {sharedList.length > 0 && trip.travelers.length > 1 && (
        <Section title="קיזוז">
          <div className="card p-4">
            {Math.abs(debtor[1]) < 0.5 ? <p className="text-lg font-semibold">מאוזנים ✓</p> : <p className="text-lg"><b>{debtor[0]}</b> חייב/ת ל<b>{creditor[0]}</b> <span className="text-2xl font-bold text-burgundy">€{Math.abs(debtor[1]).toFixed(2)}</span>{trip.ilsRate ? <span className="text-sm text-charcoal/55"> (₪{(Math.abs(debtor[1]) * trip.ilsRate).toFixed(0)})</span> : null}</p>}
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-charcoal/60 dark:text-cream/60">{net.map(([p]) => <span key={p}>{p} שילם/ה במשותף: €{sharedList.filter((x) => x.payer === p).reduce((s2, x) => s2 + eur(x), 0).toFixed(0)}</span>)}</div>
            <p className="mt-2 text-[11px] text-charcoal/50">מחושב רק על הוצאות שסומנו "משותף", חצי-חצי.{ilsMissing ? ' יש הוצאות בשקלים בלי שער – הזינו שער למטה.' : ''}</p>
          </div>
        </Section>
      )}

      <Section title="לפי יום">
        <div className="card space-y-2 p-4">
          {byDay.map(([d, v]) => (
            <div key={d} className="flex items-center gap-2 text-sm">
              <span className="w-14 shrink-0">{dayLabel(d).weekday}</span>
              <div className="relative h-5 flex-1 overflow-hidden rounded-full bg-forest/8">
                <div className={`h-full rounded-full ${trip.budgetPerDay && v > trip.budgetPerDay ? 'bg-burgundy' : 'bg-forest'}`} style={{ width: `${(v / max) * 100}%` }} />
                {trip.budgetPerDay && <div className="absolute inset-y-0 w-0.5 bg-gold" style={{ insetInlineStart: `${(trip.budgetPerDay / max) * 100}%` }} />}
              </div>
              <span className="w-14 text-end tabular-nums">€{v.toFixed(0)}</span>
            </div>
          ))}
          {trip.budgetPerDay && <p className="text-xs text-charcoal/50">הקו הזהוב = תקציב יומי €{trip.budgetPerDay}</p>}
        </div>
      </Section>
      {byCat.length > 0 && <Section title="לפי קטגוריה"><div className="card divide-y divide-black/5 dark:divide-white/5">{byCat.map(([c, v]) => <div key={c} className="flex justify-between px-4 py-2 text-sm"><span>{c}</span><span className="tabular-nums">€{v.toFixed(0)}</span></div>)}</div></Section>}
      {byPayer.some(([, v]) => v > 0) && <Section title="מי שילם"><div className="card divide-y divide-black/5 dark:divide-white/5">{byPayer.map(([p, v]) => <div key={p} className="flex justify-between px-4 py-2 text-sm"><span>{p}</span><span className="tabular-nums">€{v.toFixed(0)}</span></div>)}</div></Section>}
      <Section title="כל ההוצאות">
        <div className="card divide-y divide-black/5 dark:divide-white/5">
          {trip.expenses.map((x) => (
            <div key={x.id} className="flex items-center gap-2 px-4 py-2.5 text-sm">
              <button className="min-w-0 flex-1 text-start" onClick={() => { setE(x); window.scrollTo({ top: 0, behavior: 'smooth' }); }}><span className="block truncate font-medium">{x.title}{x.prepaid ? ' · מראש' : ''}</span><span className="text-xs text-charcoal/50">{x.date === 'before' ? 'לפני' : dayLabel(x.date).short} · {x.category} · שילם/ה {x.payer} · {x.shared ? 'משותף' : 'אישי'}</span></button>
              <span className="tabular-nums">{x.currency === 'EUR' ? '€' : '₪'}{x.amount}</span>
              <button className="text-charcoal/30" onClick={() => update((t) => { t.expenses = t.expenses.filter((y) => y.id !== x.id); }, 'נמחק')} aria-label="מחיקה"><Trash2 size={15} /></button>
            </div>
          ))}
          {!trip.expenses.length && <p className="p-4 text-center text-sm text-charcoal/50">עוד אין הוצאות</p>}
        </div>
      </Section>
      <Section title="שער חליפין (ידני)">
        <div className="card grid grid-cols-2 gap-2 p-4">
          <Field label="₪ ל-1 אירו"><input className="input" type="number" step="0.01" inputMode="decimal" defaultValue={trip.ilsRate ?? ''} onBlur={(x) => update((t) => { t.ilsRate = Number(x.target.value) || undefined; t.ilsRateDate = new Date().toISOString().slice(0, 10); })} /></Field>
          <Field label="תקציב יומי (€)"><input className="input" type="number" inputMode="decimal" defaultValue={trip.budgetPerDay ?? ''} onBlur={(x) => update((t) => { t.budgetPerDay = Number(x.target.value) || undefined; })} /></Field>
          <p className="col-span-2 text-xs text-charcoal/50">{trip.ilsRate ? `השער הוזן ב-${trip.ilsRateDate}. ` : 'לא הוזן שער – הוצאות בשקלים לא נספרות בסכום באירו. '}השער הוא ידני ולא מתעדכן אוטומטית.</p>
        </div>
      </Section>
    </div>
  );
}

export function Shopping() {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const [it, setIt] = useState<ShoppingItem>({ id: newId('shop'), name: '', priority: 'normal', bought: false });
  const set = (id: string, p: Partial<ShoppingItem>) => update((t) => { const x = t.shopping.find((y) => y.id === id); if (x) Object.assign(x, p); });
  return (
    <div className="fade-up">
      <PageTitle title="רשימת קניות" sub="אזורים: Gran Vía, Preciados, Serrano, Malasaña, Chueca, Salesas" />
      <form className="card mt-4 grid grid-cols-2 gap-2 p-4" onSubmit={(e) => { e.preventDefault(); if (!it.name) return; update((t) => { t.shopping.unshift(it); }); setIt({ id: newId('shop'), name: '', priority: 'normal', bought: false }); }}>
        <input className="input col-span-2" placeholder="מוצר" value={it.name} onChange={(e) => setIt({ ...it, name: e.target.value })} />
        <input className="input" placeholder="מותג" value={it.brand ?? ''} onChange={(e) => setIt({ ...it, brand: e.target.value })} />
        <input className="input" placeholder="מחיר צפוי" value={it.expected ?? ''} onChange={(e) => setIt({ ...it, expected: e.target.value })} />
        <input className="input" placeholder="חנות" value={it.store ?? ''} onChange={(e) => setIt({ ...it, store: e.target.value })} />
        <input className="input" placeholder="קישור" dir="ltr" value={it.url ?? ''} onChange={(e) => setIt({ ...it, url: e.target.value })} />
        <button className="btn-primary col-span-2"><Plus size={17} /> הוספה</button>
      </form>
      <div className="mt-4 space-y-2">
        {[...trip.shopping].sort((a, b) => Number(a.bought) - Number(b.bought)).map((s) => (
          <div key={s.id} className="card flex items-center gap-3 p-3">
            <input type="checkbox" className="size-6 accent-forest" checked={s.bought} onChange={() => set(s.id, { bought: !s.bought })} aria-label="נקנה" />
            <div className={`min-w-0 flex-1 ${s.bought ? 'opacity-50' : ''}`}>
              <p className="truncate font-medium">{s.name}{s.brand && s.brand !== s.name ? ` · ${s.brand}` : ''}</p>
              <p className="text-xs text-charcoal/55">{[s.store, s.expected && `צפוי ${s.expected}`, s.actual && `שולם ${s.actual}`].filter(Boolean).join(' · ') || 'תחום עניין – לא מיקום מאומת'}</p>
            </div>
            <button onClick={() => set(s.id, { priority: s.priority === 'must' ? 'normal' : 'must' })} aria-label="עדיפות"><Star size={17} className={s.priority === 'must' ? 'fill-gold text-gold' : 'text-charcoal/30'} /></button>
            <a className="grid size-9 place-items-center rounded-full bg-forest/5 text-forest" href={s.address ? gDir(s.address) : gSearch(`${s.store ?? s.brand ?? s.name} Madrid`)} target="_blank" rel="noopener" aria-label="חיפוש במפה"><Navigation size={15} /></a>
            <button className="text-charcoal/30" onClick={() => update((t) => { t.shopping = t.shopping.filter((x) => x.id !== s.id); }, 'נמחק')} aria-label="מחיקה"><Trash2 size={15} /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Tips() {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const [t, setT] = useState('');
  return (
    <div className="fade-up">
      <PageTitle title="טיפים" />
      <ul className="mt-4 space-y-2">
        {trip.tips.map((x, i) => (
          <li key={i} className="card flex items-start gap-3 p-3"><Lightbulb size={18} className="mt-0.5 shrink-0 text-gold" /><span className="flex-1">{x}</span>
            <button className="text-charcoal/30" onClick={() => update((tr) => { tr.tips.splice(i, 1); })} aria-label="מחיקה"><Trash2 size={15} /></button></li>
        ))}
      </ul>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (t) { update((tr) => { tr.tips.push(t); }); setT(''); } }}>
        <input className="input" placeholder="טיפ חדש" value={t} onChange={(e) => setT(e.target.value)} /><button className="btn-primary px-3"><Plus /></button>
      </form>
    </div>
  );
}

export function Emergency() {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  return (
    <div className="fade-up">
      <PageTitle title="חירום" />
      <a href="tel:112" className="mt-4 flex items-center justify-center gap-3 rounded-3xl bg-burgundy p-6 text-cream shadow-lg"><Phone size={28} /><span className="text-4xl font-bold">112</span></a>
      <p className="mt-2 text-center text-sm text-charcoal/60">מספר החירום האירופי – משטרה, אמבולנס, כיבוי</p>
      <a href={gDir(trip.home.address)} target="_blank" rel="noopener" className="btn-primary mt-4 w-full"><Navigation size={18} /> חזרה ל-{trip.home.address}</a>
      <a href={gDir('Madrid-Barajas Airport', 'driving')} target="_blank" rel="noopener" className="btn-ghost mt-2 w-full"><Navigation size={18} /> ניווט לשדה התעופה</a>
      <Section title="אנשי קשר ומידע (לעריכה)">
        <div className="card space-y-3 p-4">
          {trip.emergency.map((c, i) => (
            <div key={i} className="grid grid-cols-[1fr_1.4fr_auto] items-center gap-2">
              <input className="input text-sm" defaultValue={c.label} onBlur={(e) => update((t) => { t.emergency[i].label = e.target.value; })} />
              <input className="input text-sm" defaultValue={c.value} placeholder="להשלים" onBlur={(e) => update((t) => { t.emergency[i].value = e.target.value; }, 'נשמר')} />
              {/^[+\d][\d\s-]{2,}$/.test(c.value) ? <a href={`tel:${c.value.replace(/\s/g, '')}`} className="grid size-10 place-items-center rounded-full bg-forest text-cream" aria-label="חיוג"><Phone size={16} /></a> : <span className="size-10" />}
            </div>
          ))}
          <button className="btn-ghost w-full text-sm" onClick={() => update((t) => { t.emergency.push({ label: 'איש קשר', value: '' }); })}><Plus size={15} /> הוספה</button>
        </div>
      </Section>
      <p className="mt-3 px-1 text-xs text-charcoal/50">את פרטי השגרירות כדאי להעתיק מהאתר הרשמי של משרד החוץ (embassies.gov.il) לפני הנסיעה.</p>
    </div>
  );
}

export function Journal() {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const done = trip.activities.filter((a) => a.done);
  return (
    <div className="fade-up">
      <PageTitle title="יומן מסע" sub="נשמר רק אצלכם" />
      {trip.days.map((d) => (
        <Section key={d.date} title={`${dayLabel(d.date).weekday} ${dayLabel(d.date).short} · ${d.titleHe}`}>
          <div className="card p-4">
            <div className="mb-2 flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => update((t) => { const x = t.days.find((y) => y.date === d.date); if (x) x.rating = n; })} aria-label={`דירוג ${n}`}><Star size={22} className={(d.rating ?? 0) >= n ? 'fill-gold text-gold' : 'text-charcoal/20'} /></button>)}</div>
            <textarea className="input min-h-24" placeholder="מה היה הכי כיף היום?" defaultValue={d.journal ?? ''} onBlur={(e) => e.target.value !== (d.journal ?? '') && update((t) => { const x = t.days.find((y) => y.date === d.date); if (x) x.journal = e.target.value; }, 'נשמר ביומן')} />
            {done.filter((a) => a.date === d.date).length > 0 && <p className="mt-2 text-xs text-charcoal/55">ביקרנו ב: {done.filter((a) => a.date === d.date).map((a) => a.title).join(' · ')}</p>}
          </div>
        </Section>
      ))}
      <button className="btn-ghost mt-5 w-full" onClick={() => download('trip-journal.txt', trip.days.map((d) => `${d.date} ${d.titleHe} ${'★'.repeat(d.rating ?? 0)}\n${d.journal ?? ''}`).join('\n\n'), 'text/plain')}><Download size={16} /> ייצוא סיכום</button>
    </div>
  );
}

export function Assistant() {
  const trip = useTrip();
  const [chat, setChat] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const SUG = ['מה הפעילות הבאה שלנו?', 'יורד גשם, מה אפשר לעשות במקום רטירו?', 'אנחנו עייפים, איך אפשר לקצר את היום?', 'מתי צריך לצאת מטולדו כדי להגיע לשדה בזמן?', 'איפה כדאי לאכול משהו טוב לידנו?', 'אילו אטרקציות עדיין לא עשינו?'];
  const context = () => {
    const now = nowParts(trip.timezone);
    const lines = [`now_madrid: ${now.date} ${now.time}`, `home: ${trip.home.address}`, `dietary: ${trip.dietary.join(' ')}`, 'reservations:'];
    for (const r of trip.reservations) lines.push(`- ${r.title} | ${r.status} | ${r.date ?? ''} ${r.time ?? ''} | ${r.details.map((d) => `${d.label}: ${d.value}`).join('; ')}`);
    for (const d of trip.days) {
      lines.push(`## ${d.date} ${d.title}`);
      for (const a of trip.activities.filter((x) => x.date === d.date).sort((x, y) => x.order - y.order)) lines.push(`- ${a.start ?? ''}-${a.end ?? ''} ${a.title}${a.tz ? ` (${a.tz})` : ''}${a.fixed ? ' [FIXED]' : ''}${a.done ? ' [DONE]' : ''} ${a.place ? `@ ${a.place}` : ''}`);
    }
    return lines.join('\n');
  };
  const ask = async (text: string) => {
    if (!text.trim() || busy) return;
    const hist = chat.slice(-8);
    setChat((c) => [...c, { role: 'user', content: text }]); setQ(''); setBusy(true); setErr('');
    try {
      const r = await askAI({ mode: 'assistant', question: text, history: hist, context: context() });
      setChat((c) => [...c, { role: 'assistant', content: r.text }]);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <div className="fade-up">
      <PageTitle title="Madrid Mate" sub="עוזר AI שמכיר את הלו״ז שלכם" />
      <p className="mt-2 rounded-2xl bg-gold/15 p-3 text-xs">העוזר מקבל את הלו״ז וסטטוס ההזמנות (בלי מסמכים ודרכונים) כדי לענות. הוא רק מציע – שינויים מבצעים אתם בלו״ז.</p>
      <div className="mt-4 space-y-3">
        {chat.map((m, i) => <div key={i} className={`rounded-2xl p-3 ${m.role === 'user' ? 'ms-10 bg-forest text-cream' : 'me-4 card'}`}>{m.role === 'user' ? m.content : <Markdown text={m.content} />}</div>)}
        {busy && <div className="me-4 card animate-pulse p-3 text-sm text-charcoal/60">חושב…</div>}
        {err && <p className="rounded-2xl bg-burgundy/10 p-3 text-sm text-burgundy">{err}</p>}
      </div>
      {!chat.length && <div className="mt-2 flex flex-wrap gap-2">{SUG.map((s) => <button key={s} className="btn border border-forest/15 text-sm" onClick={() => ask(s)}>{s}</button>)}</div>}
      <form className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] mt-4 flex gap-2 md:bottom-4" onSubmit={(e) => { e.preventDefault(); ask(q); }}>
        <input className="input shadow-lg" placeholder="שאלו כל דבר על הטיול…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-primary px-3" disabled={busy} aria-label="שליחה"><Send size={18} className="rotate-180" /></button>
      </form>
    </div>
  );
}
