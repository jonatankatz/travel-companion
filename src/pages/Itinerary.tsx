import { useEffect, useMemo, useRef, useState } from 'react';
import { DndContext, PointerSensor, TouchSensor, KeyboardSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AlertTriangle, ArrowDownUp, Check, GripVertical, Lock, Map as MapIcon, Navigation, Plus, Route, Download, Pencil, Sparkles, Trash2, Clock, Wand2 } from 'lucide-react';
import { QuickAdd } from '../components/QuickAdd';
import { Recommend } from '../components/Recommend';
import { Optimize } from '../components/Optimize';
import type { Activity } from '../types';
import { useStore, useTrip } from '../store';
import { Badge, CatIcon, download } from '../components/ui';
import { ActivityDetail } from '../components/ActivityDetail';
import { dayLabel, nowParts, toMin } from '../lib/time';
import { dayWarnings, deadlineWarnings } from '../lib/conflicts';
import { actQuery, dayRouteUrl, gDir } from '../lib/maps';
import { useWeather, wxText } from '../lib/weather';
import { TripMap } from '../components/TripMap';
import { exportItineraryText } from '../lib/export';

export function sortedDay(acts: Activity[], date: string) {
  return acts.filter((a) => a.date === date).sort((a, b) => a.order - b.order);
}

export default function Itinerary() {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const today = nowParts(trip.timezone).date;
  const initial = trip.days.some((d) => d.date === today) ? today : (sessionStorage.getItem('day') ?? trip.days[0]?.date);
  const [date, setDate] = useState(initial);
  const [open, setOpen] = useState<Activity | null>(null);
  const [adding, setAdding] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [rec, setRec] = useState<string | null>(null);
  const [opt, setOpt] = useState(false);
  const [view, setView] = useState<'list' | 'map'>('list');
  const wx = useWeather();
  const day = trip.days.find((d) => d.date === date) ?? trip.days[0];
  const all = useMemo(() => sortedDay(trip.activities, day.date), [trip.activities, day.date]);
  const flex = all.filter((a) => a.flexible && !a.start);
  const acts = all.filter((a) => !(a.flexible && !a.start));
  const warnings = [...dayWarnings(acts, trip), ...deadlineWarnings(acts, trip)];
  const wmap = new Map(warnings.map((w) => [w.id, w]));
  const idx = trip.days.findIndex((d) => d.date === day.date);
  const w = wx?.days.find((x) => x.date === day.date);
  const now = nowParts(trip.timezone);

  useEffect(() => { sessionStorage.setItem('day', date); }, [date]);
  const tabs = useRef<HTMLDivElement>(null);
  useEffect(() => { tabs.current?.querySelector('[data-active="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }, [date]);

  // swipe between days
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: React.TouchEvent) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touch.current) return;
    const dx = e.changedTouches[0].clientX - touch.current.x, dy = e.changedTouches[0].clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 50) return;
    const next = idx + (dx > 0 ? 1 : -1); // RTL: swipe right → next day
    if (trip.days[next]) setDate(trip.days[next].date);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = acts.findIndex((a) => a.id === e.active.id), to = acts.findIndex((a) => a.id === e.over!.id);
    const ids = arrayMove(acts, from, to).map((a) => a.id);
    update((t) => { for (const a of t.activities) { const i = ids.indexOf(a.id); if (i >= 0) a.order = i + 1; } }, 'הסדר עודכן');
  };
  const sortByTime = () => update((t) => {
    const list = t.activities.filter((a) => a.date === day.date).sort((a, b) => (toMin(a.start) || 9999) - (toMin(b.start) || 9999));
    list.forEach((a, i) => (a.order = i + 1));
  }, 'מוין לפי שעה');

  return (
    <div onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div ref={tabs} className="sticky top-0 z-20 -mx-4 flex gap-2 overflow-x-auto bg-cream/90 px-4 py-3 backdrop-blur no-scrollbar dark:bg-[#0f1714]/90">
        {trip.days.map((d, i) => {
          const l = dayLabel(d.date), active = d.date === day.date;
          return (
            <button key={d.date} data-active={active} onClick={() => setDate(d.date)}
              className={`flex min-w-[68px] shrink-0 flex-col items-center rounded-2xl px-3 py-2 transition ${active ? 'bg-forest text-cream shadow-lg' : 'bg-white text-charcoal dark:bg-white/5 dark:text-cream'}`}>
              <span className="text-[11px] opacity-70">יום {i + 1}{d.date === now.date ? ' · היום' : ''}</span>
              <span className="font-semibold">{l.weekday}</span>
              <span className="text-xs opacity-80">{l.short}</span>
            </button>
          );
        })}
      </div>

      <div key={day.date} className="fade-up">
        <div className="relative overflow-hidden rounded-[28px] bg-forest p-5 text-cream">
          <div className="absolute -top-10 -left-10 size-40 rounded-full bg-gold/15" />
          <p className="font-serif text-sm italic text-gold">{day.title}</p>
          <h1 className="mt-1 text-2xl font-bold leading-tight">{day.titleHe}</h1>
          {day.theme && <p className="mt-2 text-sm text-cream/80">{day.theme}</p>}
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            {w && <span className="rounded-full bg-white/10 px-3 py-1">{wxText(w.code).icon} {w.min}°–{w.max}° · גשם {w.rain}%</span>}
            {day.routeEstimate && <span className="rounded-full bg-white/10 px-3 py-1"><Route size={12} className="inline" /> {day.routeEstimate}</span>}
          </div>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
          <button className={`btn shrink-0 text-sm ${editMode ? 'bg-burgundy text-cream' : 'bg-forest/5 text-forest dark:text-cream'}`} onClick={() => { setEditMode(!editMode); setView('list'); }}><Pencil size={16} /> {editMode ? 'סיום עריכה' : 'עריכה מהירה'}</button>
          <button className="btn shrink-0 bg-gold/30 text-sm text-[#5c4520] dark:text-gold" onClick={() => setOpt(true)}><Wand2 size={16} /> שיפור מסלול</button>
          <button className="btn-ghost shrink-0 text-sm" onClick={() => setView(view === 'list' ? 'map' : 'list')}><MapIcon size={16} /> {view === 'list' ? 'מפת היום' : 'ציר זמן'}</button>
          <a className="btn-ghost shrink-0 text-sm" href={dayRouteUrl(acts.filter((a) => a.tz !== 'Asia/Jerusalem' && a.category !== 'flight'), trip.home.address)} target="_blank" rel="noopener"><Navigation size={16} /> מסלול ב-Google Maps</a>
          <button className="btn-ghost shrink-0 text-sm" onClick={sortByTime}><ArrowDownUp size={16} /> מיון לפי שעה</button>
          <button className="btn-ghost shrink-0 text-sm" onClick={() => download(`itinerary-${trip.id}.txt`, exportItineraryText(trip), 'text/plain')}><Download size={16} /> ייצוא</button>
        </div>

        {warnings.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {warnings.map((w) => (
              <div key={w.id + w.text} className={`flex items-start gap-2 rounded-2xl p-3 text-sm ${w.level === 'danger' ? 'bg-burgundy/10 text-burgundy' : 'bg-gold/15 text-[#6b5326]'}`}>
                <AlertTriangle size={16} className="mt-0.5 shrink-0" /> {w.text}
              </div>
            ))}
          </div>
        )}

        {flex.length > 0 && (
          <div className="mt-3 rounded-3xl border border-dashed border-gold/60 bg-gold/10 p-3">
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#5c4520] dark:text-gold"><Clock size={15} /> שעה גמישה – עוד לא שובץ ({flex.length})</p>
            <div className="space-y-2">
              {flex.map((a) => (
                <div key={a.id} className="card flex items-center gap-2 p-2.5">
                  <button className="flex min-w-0 flex-1 items-center gap-2 text-start" onClick={() => setOpen(a)}><CatIcon c={a.category} size={15} /><span className="min-w-0"><span className="block truncate font-medium">{a.title}</span><span className="text-xs text-charcoal/55">{a.durationMin ?? 60} דק׳{a.place && a.place !== a.title ? ` · ${a.place}` : ''}</span></span></button>
                  <button className="btn min-h-9 shrink-0 bg-gold/30 px-3 text-sm text-[#5c4520]" onClick={() => setRec(a.id)}><Sparkles size={15} /> שעה מומלצת</button>
                  <button className="grid size-9 shrink-0 place-items-center rounded-full text-charcoal/40" onClick={() => update((t) => { t.activities = t.activities.filter((x) => x.id !== a.id); }, 'נמחק')} aria-label="מחיקה"><Trash2 size={15} /></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'map' ? (
          <div className="mt-3"><TripMap activities={acts} height="60dvh" onSelect={setOpen} showRoute /></div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={acts.map((a) => a.id)} strategy={verticalListSortingStrategy}>
              <ol className="relative mt-4 space-y-2.5 before:absolute before:top-2 before:bottom-2 before:start-[27px] before:w-px before:bg-forest/15">
                {acts.map((a) => <Row key={a.id} a={a} edit={editMode} warn={!!wmap.get(a.id)} onOpen={() => setOpen(a)} isNow={isNow(a, now, trip.timezone)} />)}
              </ol>
            </SortableContext>
          </DndContext>
        )}
        {acts.length === 0 && <p className="py-10 text-center text-charcoal/50">אין עדיין פעילויות ביום הזה</p>}

        <button className="btn-primary mt-4 w-full" onClick={() => setAdding(true)}><Plus size={18} /> הוספה ללו״ז</button>

        <div className="card mt-4 p-4">
          <label className="label">הערות ליום</label>
          <textarea className="input min-h-20" defaultValue={day.notes ?? ''} key={day.date + 'n'}
            onBlur={(e) => e.target.value !== (day.notes ?? '') && update((t) => { const d = t.days.find((x) => x.date === day.date); if (d) d.notes = e.target.value; }, 'ההערה נשמרה')} placeholder="מה חשוב לזכור היום…" />
          {day.route && <p className="mt-3 text-xs text-charcoal/60 dark:text-cream/60"><b>מסלול מוצע:</b> {day.route}</p>}
        </div>
      </div>

      {open && <ActivityDetail act={open} onClose={() => setOpen(null)} />}
      {adding && <QuickAdd date={day.date} onClose={() => setAdding(false)} />}
      {rec && <Recommend id={rec} onClose={() => setRec(null)} />}
      {opt && <Optimize date={day.date} onClose={() => setOpt(false)} />}
    </div>
  );
}

function isNow(a: Activity, now: { date: string; time: string }, tz: string) {
  if (a.date !== now.date || !a.start || (a.tz && a.tz !== tz)) return false;
  const n = toMin(now.time);
  return n >= toMin(a.start) && n < (a.end ? toMin(a.end) : toMin(a.start) + 30);
}

function Row({ a, warn, onOpen, isNow, edit }: { a: Activity; warn: boolean; onOpen: () => void; isNow: boolean; edit?: boolean }) {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: a.id });
  const res = trip.reservations.find((r) => r.id === a.reservationId);
  const q = actQuery(a);
  const patch = (p: Partial<Activity>, msg?: string) => update((t) => { const x = t.activities.find((y) => y.id === a.id); if (x) Object.assign(x, p); }, msg);
  if (edit) return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 30 : undefined }} className="card flex items-center gap-2 p-2.5">
      <button {...attributes} {...listeners} className="grid h-11 w-7 shrink-0 cursor-grab touch-none place-items-center text-charcoal/40" aria-label="גרירה"><GripVertical size={20} /></button>
      <div className="min-w-0 flex-1 space-y-1.5">
        <input className="input py-1.5 text-[15px] font-medium" defaultValue={a.title} onBlur={(e) => e.target.value.trim() && e.target.value !== a.title && patch({ title: e.target.value.trim() })} />
        <div className="flex items-center gap-1.5" dir="ltr">
          <input type="time" className="input w-[6.6rem] py-1 text-sm" value={a.start ?? ''} disabled={a.fixed} onChange={(e) => patch({ start: e.target.value || undefined, flexible: false })} aria-label="התחלה" />
          <span className="text-charcoal/40">–</span>
          <input type="time" className="input w-[6.6rem] py-1 text-sm" value={a.end ?? ''} disabled={a.fixed} onChange={(e) => patch({ end: e.target.value || undefined })} aria-label="סיום" />
          {a.fixed && <Lock size={14} className="text-burgundy" />}
        </div>
      </div>
      <button className="grid size-10 shrink-0 place-items-center rounded-full bg-burgundy/10 text-burgundy" onClick={() => { if (a.fixed && !window.confirm('זו הזמנה/טיסה קבועה. למחוק בכל זאת?')) return; update((t) => { t.activities = t.activities.filter((x) => x.id !== a.id); }, `"${a.title}" נמחק`); }} aria-label="מחיקה"><Trash2 size={17} /></button>
    </li>
  );
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 30 : undefined }}
      className={`relative flex items-stretch gap-2 ${isDragging ? 'opacity-90' : ''}`}>
      <div className="relative z-10 flex w-14 shrink-0 flex-col items-center pt-3">
        <span className={`text-[13px] font-semibold tabular-nums ${isNow ? 'text-burgundy' : ''}`}>{a.start ?? '—'}</span>
        {a.tz === 'Asia/Jerusalem' && <span className="text-[9px] text-charcoal/50">ישראל</span>}
        <span className={`mt-1 size-2.5 rounded-full ring-4 ring-cream dark:ring-[#0f1714] ${a.done ? 'bg-sage' : isNow ? 'bg-burgundy' : a.fixed ? 'bg-burgundy/70' : 'bg-gold'}`} />
      </div>
      <div className={`card flex min-w-0 flex-1 items-center gap-2 p-3 ${a.done ? 'opacity-55' : ''} ${isNow ? 'ring-2 ring-burgundy/50' : ''} ${warn ? 'ring-2 ring-gold/60' : ''}`}>
        <button {...attributes} {...listeners} className="-ms-1 grid h-10 w-6 shrink-0 cursor-grab touch-none place-items-center text-charcoal/30" aria-label="גרירה לשינוי סדר"><GripVertical size={18} /></button>
        <button className="flex min-w-0 flex-1 items-center gap-3 text-start" onClick={onOpen}>
          <CatIcon c={a.category} size={16} />
          <span className="min-w-0 flex-1">
            <span className={`line-clamp-2 block font-medium leading-snug ${a.done ? 'line-through' : ''}`}>{a.title}</span>
            <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-charcoal/60 dark:text-cream/60">
              {a.end && <span dir="ltr">{a.start}–{a.end}</span>}
              {res && <Badge status={res.status} />}
              {a.fixed && <Lock size={11} className="text-burgundy" />}
              {a.priority === 'optional' && <span>אופציונלי</span>}
              {a.verification === 'pending' && <span className="text-[#8a6a2b]">לאימות</span>}
              {a.favorite && <span className="text-burgundy">♥</span>}
            </span>
          </span>
        </button>
        {q && <a href={gDir(q, a.travelMode ?? 'walking')} target="_blank" rel="noopener" className="grid size-10 shrink-0 place-items-center rounded-full bg-forest/5 text-forest dark:text-gold" aria-label="ניווט"><Navigation size={17} /></a>}
        <button onClick={() => update((t) => { const x = t.activities.find((y) => y.id === a.id); if (x) x.done = !x.done; })} className={`grid size-10 shrink-0 place-items-center rounded-full ${a.done ? 'bg-sage/60 text-forest' : 'bg-forest/5 text-charcoal/40'}`} aria-label="בוצע"><Check size={17} /></button>
      </div>
    </li>
  );
}
