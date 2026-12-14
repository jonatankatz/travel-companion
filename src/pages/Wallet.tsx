import { useEffect, useRef, useState } from 'react';
import { Sparkles, Camera, Download, ExternalLink, FileText, Maximize, Navigation, Paperclip, Pencil, Plus, Trash2, Upload, Cloud, HardDrive } from 'lucide-react';
import type { DocMeta, Reservation, ResStatus } from '../types';
import { newId, useStore, useTrip } from '../store';
import { Badge, Field, PageTitle, Sheet, STATUS, VERIF, download } from '../components/ui';
import { ALLOWED, MAX_BYTES, deleteFile, isLocal, loadFile, saveFile } from '../lib/docs';
import { gDir } from '../lib/maps';
import { dayLabel } from '../lib/time';

const KIND_HE: Record<Reservation['kind'], string> = { flight: 'טיסות', hotel: 'לינה', car: 'רכב', restaurant: 'מסעדות', ticket: 'כרטיסים', storage: 'אחסון', insurance: 'ביטוח', other: 'אחר' };
const ORDER: Reservation['kind'][] = ['flight', 'hotel', 'car', 'restaurant', 'ticket', 'storage', 'insurance', 'other'];

export default function Wallet() {
  const trip = useTrip();
  const [tab, setTab] = useState<'res' | 'docs'>('res');
  const [edit, setEdit] = useState<Reservation | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [viewDoc, setViewDoc] = useState<DocMeta | null>(null);
  const [upFor, setUpFor] = useState<string | undefined | null>(null);
  const [kind, setKind] = useState<Reservation['kind'] | 'all'>('all');
  const [docCat, setDocCat] = useState<string>('all');
  const kinds = ORDER.filter((k) => trip.reservations.some((r) => r.kind === k));

  return (
    <div className="fade-up">
      <PageTitle title="הזמנות ומסמכים" sub="כל האישורים, הכרטיסים והסטטוסים במקום אחד" />
      <div className="mt-4 grid grid-cols-2 rounded-2xl bg-forest/5 p-1 dark:bg-white/5">
        {(['res', 'docs'] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={`rounded-xl py-2.5 font-medium ${tab === t ? 'bg-white shadow dark:bg-white/10' : 'text-charcoal/60 dark:text-cream/60'}`}>{t === 'res' ? `הזמנות (${trip.reservations.length})` : `מסמכים (${trip.documents.length})`}</button>)}
      </div>

      {tab === 'res' ? (
        <>
          <div className="sticky top-0 z-20 -mx-4 mt-3 flex gap-2 overflow-x-auto bg-cream/90 px-4 py-2 backdrop-blur no-scrollbar dark:bg-[#0f1714]/90">
            {(['all', ...kinds] as const).map((k) => (
              <button key={k} onClick={() => setKind(k)} className={`btn shrink-0 min-h-9 px-3 text-sm ${kind === k ? 'bg-forest text-cream' : 'bg-white text-charcoal dark:bg-white/5 dark:text-cream'}`}>
                {k === 'all' ? 'הכול' : KIND_HE[k]} <span className="opacity-60">{k === 'all' ? trip.reservations.length : trip.reservations.filter((r) => r.kind === k).length}</span>
              </button>
            ))}
          </div>
          <div className="mt-3 space-y-3">
            {trip.reservations.filter((r) => kind === 'all' || r.kind === kind).sort((a, b) => ((a.date ?? '') + (a.time ?? '')).localeCompare((b.date ?? '') + (b.time ?? ''))).map((r) => <ResCard key={r.id} r={r} onEdit={() => { setIsNew(false); setEdit(r); }} onDoc={setViewDoc} onUpload={() => setUpFor(r.id)} />)}
          </div>
          <button className="btn-primary mt-5 w-full" onClick={() => { setIsNew(true); setEdit({ id: newId('res'), kind: kind === 'all' ? 'restaurant' : kind, title: '', status: 'pending', details: [], docIds: [], verification: 'confirmed' }); }}><Plus size={18} /> הזמנה חדשה</button>
        </>
      ) : (
        <>
          <button className="btn-primary mt-4 w-full" onClick={() => setUpFor(undefined)}><Upload size={18} /> העלאת מסמך</button>
          <p className="mt-2 px-1 text-xs text-charcoal/55 dark:text-cream/55">PDF, JPG, PNG או WEBP עד 4MB. הקבצים נשמרים במכשיר{useStore.getState().settings.cloud ? ' ומסונכרנים לענן הפרטי שלכם' : ' בלבד (הפעילו סנכרון בהגדרות כדי לשתף בין הטלפונים)'}.</p>
          {trip.documents.length > 0 && (
            <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
              {[['all', 'הכול'] as const, ...CATS.filter(([k]) => trip.documents.some((d) => d.category === k))].map(([k, he]) => (
                <button key={k} onClick={() => setDocCat(k)} className={`btn shrink-0 min-h-9 px-3 text-sm ${docCat === k ? 'bg-forest text-cream' : 'bg-white dark:bg-white/5'}`}>{he}</button>
              ))}
            </div>
          )}
          <div className="mt-4 space-y-2">
            {trip.documents.filter((d) => docCat === 'all' || d.category === docCat).map((d) => <DocRow key={d.id} d={d} onOpen={() => setViewDoc(d)} />)}
            {!trip.documents.length && <p className="py-8 text-center text-charcoal/50">עוד לא הועלו מסמכים</p>}
          </div>
        </>
      )}
      {edit && <ResEditor r={edit} isNew={isNew} onClose={() => setEdit(null)} />}
      {viewDoc && <DocViewer d={viewDoc} onClose={() => setViewDoc(null)} />}
      {upFor !== null && <Uploader reservationId={upFor} onClose={() => setUpFor(null)} />}
    </div>
  );
}

function ResCard({ r, onEdit, onDoc, onUpload }: { r: Reservation; onEdit: () => void; onDoc: (d: DocMeta) => void; onUpload: () => void }) {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const docs = trip.documents.filter((d) => r.docIds.includes(d.id));
  const setStatus = (s: ResStatus) => update((t) => { const x = t.reservations.find((y) => y.id === r.id); if (x) x.status = s; }, `סטטוס: ${STATUS[s].he}`);
  return (
    <div className="card overflow-hidden">
      <div className={`h-1.5 ${r.status === 'confirmed' ? 'bg-forest' : r.status === 'waitlist' || r.status === 'pending' ? 'bg-gold' : r.status === 'not_booked' ? 'bg-burgundy' : 'bg-sage'}`} />
      <div className="p-4">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold">{r.title}</p>
            {r.date && <p className="text-sm text-charcoal/60 dark:text-cream/60">{dayLabel(r.date).weekday} {dayLabel(r.date).short}{r.time ? ` · ${r.time}` : ''}{r.tz === 'Asia/Jerusalem' ? ' (שעון ישראל)' : ''}</p>}
          </div>
          <Badge status={r.status} />
          <button className="grid size-9 place-items-center rounded-full bg-forest/5" onClick={onEdit} aria-label="עריכה"><Pencil size={15} /></button>
        </div>
        {r.ref && <p className="mt-2 font-mono text-lg tracking-wider" dir="ltr">{r.ref}</p>}
        {r.details.length > 0 && (
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            {r.details.map((d, i) => <div key={i} className="contents"><dt className="text-charcoal/55 dark:text-cream/55">{d.label}</dt><dd className={/ממתין|לא הוזן|לא אומת|לאימות/.test(d.value) ? 'text-[#8a6a2b]' : ''}>{d.value}</dd></div>)}
          </dl>
        )}
        {r.notes && <p className="mt-2 rounded-xl bg-burgundy/5 p-2 text-sm">{r.notes}</p>}
        <p className="mt-2 text-[11px] text-charcoal/45 dark:text-cream/45">{VERIF[r.verification]}</p>
        <div className="mt-3 flex gap-1.5 overflow-x-auto no-scrollbar">
          {(['confirmed', 'waitlist', 'pending', 'not_booked', 'walk_in', 'cancelled', 'completed'] as ResStatus[]).map((s) => (
            <button key={s} onClick={() => setStatus(s)} className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${r.status === s ? STATUS[s].cls + ' ring-2 ring-offset-1 ring-forest/30' : 'bg-black/5 dark:bg-white/10'}`}>{STATUS[s].he}</button>
          ))}
        </div>
        {docs.length > 0 && <div className="mt-3 space-y-1.5">{docs.map((d) => <button key={d.id} onClick={() => onDoc(d)} className="flex w-full items-center gap-2 rounded-xl bg-forest/5 px-3 py-2 text-start text-sm dark:bg-white/5"><FileText size={16} /> <span className="truncate">{d.title}</span></button>)}</div>}
        <div className="mt-3 flex flex-wrap gap-2">
          {r.address && <a className="btn-ghost min-h-9 px-3 text-sm" href={gDir(r.address.replace(/\(.*?\)/g, ''), r.kind === 'car' ? 'transit' : 'walking')} target="_blank" rel="noopener"><Navigation size={15} /> ניווט</a>}
          {r.url && <a className="btn-ghost min-h-9 px-3 text-sm" href={r.url} target="_blank" rel="noopener"><ExternalLink size={15} /> אתר</a>}
          <button className="btn-ghost min-h-9 px-3 text-sm" onClick={onUpload}><Paperclip size={15} /> צירוף מסמך</button>
        </div>
      </div>
    </div>
  );
}

function ResEditor({ r: init, isNew, onClose }: { r: Reservation; isNew: boolean; onClose: () => void }) {
  const update = useStore((s) => s.update);
  const [r, setR] = useState(init);
  const set = <K extends keyof Reservation>(k: K, v: Reservation[K]) => setR((p) => ({ ...p, [k]: v }));
  return (
    <Sheet open onClose={onClose} title={isNew ? 'הזמנה חדשה' : 'עריכת הזמנה'}>
      <form className="space-y-3 pb-3" onSubmit={(e) => {
        e.preventDefault();
        update((t) => { const i = t.reservations.findIndex((x) => x.id === r.id); const clean = { ...r, details: r.details.filter((d) => d.label || d.value) }; if (i >= 0) t.reservations[i] = clean; else t.reservations.push(clean); }, 'נשמר');
        onClose();
      }}>
        <Field label="שם"><input className="input" value={r.title} onChange={(e) => set('title', e.target.value)} required /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="סוג"><select className="input" value={r.kind} onChange={(e) => set('kind', e.target.value as Reservation['kind'])}>{ORDER.map((k) => <option key={k} value={k}>{KIND_HE[k]}</option>)}</select></Field>
          <Field label="סטטוס"><select className="input" value={r.status} onChange={(e) => set('status', e.target.value as ResStatus)}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.he}</option>)}</select></Field>
          <Field label="תאריך"><input className="input" type="date" value={r.date ?? ''} onChange={(e) => set('date', e.target.value || undefined)} /></Field>
          <Field label="שעה"><input className="input" type="time" value={r.time ?? ''} onChange={(e) => set('time', e.target.value || undefined)} /></Field>
        </div>
        <Field label="מספר הזמנה / קוד"><input className="input font-mono" dir="ltr" value={r.ref ?? ''} onChange={(e) => set('ref', e.target.value)} /></Field>
        <Field label="כתובת"><input className="input" value={r.address ?? ''} onChange={(e) => set('address', e.target.value || undefined)} /></Field>
        <Field label="אתר"><input className="input" dir="ltr" type="url" value={r.url ?? ''} onChange={(e) => set('url', e.target.value || undefined)} /></Field>
        <div>
          <span className="label">פרטים נוספים</span>
          <div className="space-y-2">
            {r.details.map((d, i) => (
              <div key={i} className="flex gap-2">
                <input className="input w-2/5" placeholder="שדה" value={d.label} onChange={(e) => set('details', r.details.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                <input className="input" placeholder="ערך" value={d.value} onChange={(e) => set('details', r.details.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))} />
                <button type="button" className="btn-danger px-3" onClick={() => set('details', r.details.filter((_, j) => j !== i))} aria-label="הסרה"><Trash2 size={15} /></button>
              </div>
            ))}
            <button type="button" className="btn-ghost w-full text-sm" onClick={() => set('details', [...r.details, { label: '', value: '' }])}><Plus size={15} /> שדה</button>
          </div>
        </div>
        <Field label="הערות"><textarea className="input" value={r.notes ?? ''} onChange={(e) => set('notes', e.target.value || undefined)} /></Field>
        <button className="btn-primary w-full">שמירה</button>
        {!isNew && <button type="button" className="btn-danger w-full" onClick={() => { update((t) => { t.reservations = t.reservations.filter((x) => x.id !== r.id); t.activities.forEach((a) => { if (a.reservationId === r.id) a.reservationId = undefined; }); }, 'ההזמנה נמחקה'); onClose(); }}><Trash2 size={16} /> מחיקה</button>}
      </form>
    </Sheet>
  );
}

const CATS: [DocMeta['category'], string][] = [['outbound', 'טיסת הלוך'], ['return', 'טיסת חזור'], ['hotel', 'לינה'], ['car', 'רכב'], ['restaurant', 'מסעדה'], ['ticket', 'כרטיס כניסה'], ['insurance', 'ביטוח'], ['other', 'אחר']];

function Uploader({ reservationId, onClose, replace }: { reservationId?: string; onClose: () => void; replace?: DocMeta }) {
  const trip = useTrip();
  const update = useStore((s) => s.update);
  const res = trip.reservations.find((r) => r.id === reservationId);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState(replace?.title ?? (res ? `אישור – ${res.title}` : ''));
  const [cat, setCat] = useState<DocMeta['category']>(replace?.category ?? (res?.kind === 'flight' ? (res.id.includes('return') ? 'return' : 'outbound') : res?.kind ?? 'other'));
  const [resId, setResId] = useState(replace?.reservationId ?? reservationId ?? '');
  const [ref, setRef] = useState(replace?.ref ?? '');
  const [notes, setNotes] = useState(replace?.notes ?? '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [ai, setAi] = useState<{ state: 'idle' | 'busy' | 'done'; summary?: string; details?: { label: string; value: string }[]; date?: string; time?: string }>({ state: 'idle' });
  const [applyDetails, setApplyDetails] = useState(true);
  const cam = useRef<HTMLInputElement>(null), pick = useRef<HTMLInputElement>(null);

  const choose = (f?: File) => {
    setErr('');
    if (!f) return;
    if (!ALLOWED.includes(f.type)) return setErr('סוג קובץ לא נתמך. אפשר PDF, JPG, PNG או WEBP.');
    if (f.size > MAX_BYTES) return setErr(`הקובץ גדול מדי (${(f.size / 1048576).toFixed(1)}MB). המקסימום 4MB – אפשר לצלם מסך במקום.`);
    setFile(f); if (!title) setTitle(f.name.replace(/\.\w+$/, ''));
    setAi({ state: 'idle' });
  };
  const autoDetect = async () => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return setErr('לזיהוי אוטומטי הקובץ צריך להיות עד 3MB. אפשר למלא ידנית או לצלם מסך של העמוד הרלוונטי.');
    setErr(''); setAi({ state: 'busy' });
    try {
      const data = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(file); });
      if (!navigator.onLine) throw new Error('אין חיבור לאינטרנט');
      const resp = await fetch('/api/extract', { method: 'POST', headers: { 'content-type': 'application/json', 'x-trip-passcode': useStore.getState().settings.passcode }, body: JSON.stringify({ data, mime: file.type, reservations: trip.reservations.map((r) => ({ id: r.id, title: r.title, kind: r.kind, date: r.date })) }) });
      const out = await resp.json().catch(() => ({ error: `HTTP ${resp.status}` }));
      if (!resp.ok) throw new Error(out.error ?? `HTTP ${resp.status}`);
      if (out.title) setTitle(out.title);
      if (out.category) setCat(out.category);
      if (out.reservationId) setResId(out.reservationId);
      if (out.ref) setRef(out.ref);
      setAi({ state: 'done', summary: out.summary, details: (out.details ?? []).filter((d: { value: string }) => d.value), date: out.date, time: out.time });
    } catch (e) { setAi({ state: 'idle' }); setErr('הזיהוי נכשל: ' + (e as Error).message + '. אפשר למלא ידנית.'); }
  };
  const save = async () => {
    if (!file && !replace) return setErr('לא נבחר קובץ');
    setBusy(true);
    try {
      const id = replace?.id ?? newId('doc');
      let where = 'local';
      if (file) where = await saveFile(id, file);
      const meta: DocMeta = { id, title: title || 'מסמך', category: cat, fileName: file?.name ?? replace!.fileName, mime: file?.type ?? replace!.mime, size: file?.size ?? replace!.size, ref: ref || undefined, notes: notes || undefined, reservationId: resId || undefined, createdAt: replace?.createdAt ?? new Date().toISOString() };
      update((t) => {
        const i = t.documents.findIndex((d) => d.id === id);
        if (i >= 0) t.documents[i] = meta; else t.documents.push(meta);
        for (const r of t.reservations) r.docIds = r.docIds.filter((x) => x !== id);
        const r = t.reservations.find((x) => x.id === resId);
        if (r) {
          r.docIds.push(id);
          if (ref && !r.ref) r.ref = ref;
          // never overwrite: only add facts the reservation doesn't have yet
          if (applyDetails && ai.details) for (const d of ai.details) {
            const ex = r.details.find((x) => x.label === d.label);
            if (!ex) r.details.push(d);
            else if (/ממתין|לא הוזן|לא אומת|^$/.test(ex.value)) ex.value = d.value;
          }
        }
      }, where === 'cloud' ? 'המסמך נשמר ומסונכרן' : 'המסמך נשמר במכשיר');
      onClose();
    } catch (e) { setErr('השמירה נכשלה: ' + (e as Error).message); } finally { setBusy(false); }
  };
  return (
    <Sheet open onClose={onClose} title={replace ? 'החלפת קובץ' : 'העלאת מסמך'}>
      <div className="space-y-3 pb-3">
        <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => choose(e.target.files?.[0])} />
        <input ref={pick} type="file" accept=".pdf,image/jpeg,image/png,image/webp" hidden onChange={(e) => choose(e.target.files?.[0])} />
        <div className="grid grid-cols-2 gap-2">
          <button className="btn-ghost min-h-16 flex-col gap-1" onClick={() => cam.current?.click()}><Camera /> צילום</button>
          <button className="btn-ghost min-h-16 flex-col gap-1" onClick={() => pick.current?.click()}><Upload /> בחירת קובץ</button>
        </div>
        {file && <p className="rounded-xl bg-sage/20 p-2 text-sm">✓ {file.name} · {(file.size / 1024).toFixed(0)}KB</p>}
        {file && ai.state !== 'done' && (
          <div className="rounded-2xl border border-gold/40 bg-gold/10 p-3">
            <button className="btn w-full bg-gold/30 text-[#5c4520]" onClick={autoDetect} disabled={ai.state === 'busy'}>
              <Sparkles size={17} className={ai.state === 'busy' ? 'animate-pulse' : ''} /> {ai.state === 'busy' ? 'קורא את המסמך…' : 'זיהוי וסיווג אוטומטי'}
            </button>
            <p className="mt-1.5 text-[11px] text-charcoal/60">המסמך יישלח ל-Claude רק אם תלחצו. הוא ממלא את השדות, ואתם בודקים לפני השמירה.</p>
          </div>
        )}
        {ai.state === 'done' && (
          <div className="rounded-2xl bg-gold/10 p-3 text-sm">
            <p className="font-medium"><Sparkles size={14} className="inline text-gold" /> {ai.summary || 'זוהה'}</p>
            {!!ai.details?.length && (
              <>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">{ai.details.map((d, i) => <div key={i} className="contents"><dt className="text-charcoal/55">{d.label}</dt><dd>{d.value}</dd></div>)}</dl>
                {resId && <label className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" className="size-4 accent-forest" checked={applyDetails} onChange={(e) => setApplyDetails(e.target.checked)} /> להוסיף את הפרטים החסרים להזמנה (לא דורס פרטים קיימים)</label>}
              </>
            )}
            <p className="mt-1 text-[11px] text-charcoal/50">נוצר ע״י AI – בדקו את השדות למטה לפני השמירה.</p>
          </div>
        )}
        {err && <p className="rounded-xl bg-burgundy/10 p-2 text-sm text-burgundy">{err}</p>}
        <Field label="כותרת"><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="קטגוריה"><select className="input" value={cat} onChange={(e) => setCat(e.target.value as DocMeta['category'])}>{CATS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="שייך להזמנה"><select className="input" value={resId} onChange={(e) => setResId(e.target.value)}><option value="">ללא</option>{trip.reservations.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}</select></Field>
        </div>
        <Field label="מספר הזמנה"><input className="input font-mono" dir="ltr" value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
        <Field label="הערות"><input className="input" value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
        <button className="btn-primary w-full" onClick={save} disabled={busy}>{busy ? 'שומר…' : 'שמירה'}</button>
      </div>
    </Sheet>
  );
}

function DocRow({ d, onOpen }: { d: DocMeta; onOpen: () => void }) {
  const [local, setLocal] = useState<boolean | null>(null);
  useEffect(() => { isLocal(d.id).then(setLocal); }, [d.id]);
  return (
    <button onClick={onOpen} className="card flex w-full items-center gap-3 p-3 text-start">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-forest/10 text-forest dark:text-gold"><FileText size={20} /></span>
      <span className="min-w-0 flex-1"><span className="block truncate font-medium">{d.title}</span><span className="text-xs text-charcoal/55 dark:text-cream/55">{CATS.find((c) => c[0] === d.category)?.[1]} · {(d.size / 1024).toFixed(0)}KB{d.ref ? ` · ${d.ref}` : ''}</span></span>
      {local === true && <HardDrive size={15} className="text-sage" aria-label="זמין אופליין" />}
      {local === false && <Cloud size={15} className="text-charcoal/40" aria-label="בענן" />}
    </button>
  );
}

function DocViewer({ d, onClose }: { d: DocMeta; onClose: () => void }) {
  const update = useStore((s) => s.update);
  const [url, setUrl] = useState<string>();
  const [blob, setBlob] = useState<Blob>();
  const [err, setErr] = useState('');
  const [full, setFull] = useState(false);
  const [replace, setReplace] = useState(false);
  useEffect(() => {
    let u: string | undefined;
    loadFile(d.id).then((b) => { if (!b) { setErr('הקובץ לא נמצא במכשיר הזה. הפעילו סנכרון ענן או העלו מחדש.'); return; } setBlob(b); u = URL.createObjectURL(b); setUrl(u); }).catch((e) => setErr(String(e)));
    return () => { if (u) URL.revokeObjectURL(u); };
  }, [d.id]);
  if (replace) return <Uploader replace={d} reservationId={d.reservationId} onClose={() => { setReplace(false); onClose(); }} />;
  const isImg = d.mime.startsWith('image/');
  return (
    <>
      <Sheet open onClose={onClose} wide title={d.title}>
        <div className="space-y-3 pb-3">
          {err && <p className="rounded-xl bg-burgundy/10 p-3 text-sm text-burgundy">{err}</p>}
          {!url && !err && <div className="h-64 animate-pulse rounded-2xl bg-forest/10" />}
          {url && (isImg ? <img src={url} alt={d.title} className="max-h-[60dvh] w-full rounded-2xl bg-white object-contain" /> : <iframe src={url} title={d.title} className="h-[60dvh] w-full rounded-2xl bg-white" />)}
          {d.ref && <p className="text-center font-mono text-xl tracking-widest" dir="ltr">{d.ref}</p>}
          {d.notes && <p className="text-sm">{d.notes}</p>}
          <div className="grid grid-cols-2 gap-2">
            {url && <button className="btn-primary" onClick={() => (isImg ? setFull(true) : window.open(url, '_blank'))}><Maximize size={17} /> מסך מלא</button>}
            {blob && <button className="btn-ghost" onClick={() => download(d.fileName, blob)}><Download size={17} /> הורדה</button>}
            <button className="btn-ghost" onClick={() => setReplace(true)}><Upload size={17} /> החלפה</button>
            <button className="btn-danger" onClick={() => { deleteFile(d.id); update((t) => { t.documents = t.documents.filter((x) => x.id !== d.id); t.reservations.forEach((r) => (r.docIds = r.docIds.filter((x) => x !== d.id))); }, 'המסמך נמחק'); onClose(); }}><Trash2 size={17} /> מחיקה</button>
          </div>
        </div>
      </Sheet>
      {full && url && (
        <div className="fixed inset-0 z-[2000] grid place-items-center bg-white p-2" onClick={() => setFull(false)}>
          <img src={url} alt={d.title} className="max-h-full max-w-full object-contain" />
          <p className="absolute bottom-[max(env(safe-area-inset-bottom),12px)] rounded-full bg-black/60 px-4 py-1 text-sm text-white">הקישו לסגירה · הגבירו בהירות מסך לסריקה</p>
        </div>
      )}
    </>
  );
}
