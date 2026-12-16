import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, MapPin, ShieldCheck, TicketCheck, X } from 'lucide-react';
import type { QueueState } from '../types';
import { getEstimatedWait, getWaitingCount } from '../lib/queue';
import { CategoryMark, StatusPill, formatMinutes } from './Shared';

export function BookingModal({ queue, defaultCounterId, onClose, onConfirm }: { queue: QueueState; defaultCounterId: string | null; onClose: () => void; onConfirm: (counterId: string, name: string) => void }) {
  const [counterId, setCounterId] = useState(defaultCounterId ?? queue.counters.find((counter) => counter.status === 'open')?.id ?? '');
  const [name, setName] = useState('Maya Chen');
  const [step, setStep] = useState<'service' | 'details'>(defaultCounterId ? 'details' : 'service');
  const [nameError, setNameError] = useState('');
  const selected = queue.counters.find((counter) => counter.id === counterId);
  const location = selected && queue.locations.find((entry) => entry.id === selected.locationId);
  const wait = selected ? getEstimatedWait(queue, selected.id) : 0;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#101a32]/45 p-0 backdrop-blur-[3px] sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div role="dialog" aria-modal="true" aria-labelledby="booking-title" className="max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-t-[26px] bg-white shadow-[0_24px_80px_rgba(11,24,54,.25)] sm:rounded-[26px]">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-7"><div><div className="text-[10px] font-bold uppercase tracking-[.15em] text-brand-500">Digital token</div><h2 id="booking-title" className="mt-1 text-lg font-extrabold tracking-tight text-ink">{step === 'service' ? 'Choose your service' : 'Reserve your place'}</h2></div><button onClick={onClose} aria-label="Close booking" className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-50 hover:text-ink"><X size={18} /></button></div>
      {step === 'service' ? <div className="p-5 sm:p-7"><p className="mb-4 text-xs leading-5 text-slate-500">Pick the counter that matches what you need. You can see the live line before confirming.</p><div className="max-h-[48vh] space-y-3 overflow-y-auto pr-1">{queue.locations.map((place) => {
        const counters = queue.counters.filter((counter) => counter.locationId === place.id && counter.status === 'open');
        if (!counters.length) return null;
        return <div key={place.id}><div className="mb-2 flex items-center gap-2"><CategoryMark category={place.category} size="sm" /><div><div className="text-[11px] font-bold text-ink">{place.name}</div><div className="text-[9px] text-slate-400">{place.area} · Open until {place.openUntil}</div></div></div><div className="space-y-2 pl-10">{counters.map((counter) => <button key={counter.id} onClick={() => setCounterId(counter.id)} className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${counterId === counter.id ? 'border-brand-300 bg-brand-50/60 ring-2 ring-brand-50' : 'border-slate-100 hover:border-brand-100'}`}><span className={`h-4 w-4 rounded-full border-2 ${counterId === counter.id ? 'border-brand-500 bg-brand-500 shadow-[inset_0_0_0_3px_white]' : 'border-slate-300'}`} /><span className="min-w-0 flex-1"><span className="block text-[11px] font-bold text-ink">{counter.service}</span><span className="mt-1 block text-[9px] text-slate-400">{counter.label} · {getWaitingCount(queue, counter.id)} waiting</span></span><span className="text-right"><span className="block text-[11px] font-bold text-ink">~{formatMinutes(getEstimatedWait(queue, counter.id))}</span><span className="text-[9px] text-slate-400">estimated</span></span></button>)}</div></div>;
      })}</div><div className="mt-5 flex justify-end border-t border-slate-100 pt-4"><button disabled={!selected} onClick={() => setStep('details')} className="inline-flex items-center rounded-xl bg-brand-500 px-5 py-3 text-xs font-bold text-white transition hover:bg-brand-600 disabled:bg-slate-200">Continue <ArrowRight size={14} className="ml-2" /></button></div></div> : <div className="p-5 sm:p-7">
        {selected && location && <div className="rounded-2xl border border-slate-100 bg-[#f8faff] p-4"><div className="flex items-center gap-3"><CategoryMark category={location.category} /><div className="min-w-0 flex-1"><div className="truncate text-xs font-bold text-ink">{location.name}</div><div className="mt-1 flex items-center gap-1 text-[10px] text-slate-400"><MapPin size={11} /> {location.area} · {selected.service}</div></div><StatusPill status="open" label="Open" /></div><div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-xl bg-white p-3"><div className="text-[9px] font-semibold text-slate-400">Estimated wait</div><div className="mt-1 text-lg font-extrabold text-ink">~{formatMinutes(wait)}</div></div><div className="rounded-xl bg-white p-3"><div className="text-[9px] font-semibold text-slate-400">People ahead</div><div className="mt-1 text-lg font-extrabold text-ink">{getWaitingCount(queue, selected.id)} <span className="text-[10px] font-semibold text-slate-400">people</span></div></div></div></div>}
        <label className="mt-5 block text-[11px] font-bold text-ink" htmlFor="visitor-name">Name for your token</label><input id="visitor-name" value={name} onChange={(event) => { setName(event.target.value); setNameError(''); }} maxLength={60} placeholder="Your name" className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3.5 text-xs text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-300 focus:ring-4 focus:ring-brand-50" />{nameError && <div className="mt-1.5 text-[10px] font-semibold text-rose-600">{nameError}</div>}
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50/70 px-3.5 py-3 text-[10px] leading-5 text-emerald-800"><ShieldCheck size={14} className="mt-0.5 shrink-0" />Your token is a place in line, not a fixed appointment. Please check the live tracker before leaving.</div>
        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><button onClick={() => defaultCounterId ? onClose() : setStep('service')} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-[11px] font-bold text-slate-500 hover:bg-slate-50"><ArrowLeft size={14} /> {defaultCounterId ? 'Cancel' : 'Back'}</button><button onClick={() => { if (!name.trim()) { setNameError('Please enter a name for the token.'); return; } if (selected) onConfirm(selected.id, name.trim()); }} disabled={!selected} className="inline-flex items-center rounded-xl bg-brand-500 px-5 py-3 text-xs font-bold text-white shadow-[0_5px_14px_rgba(49,94,247,.2)] transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-200"><TicketCheck size={15} className="mr-2" />Confirm token</button></div>
      </div>}
    </div>
  </div>;
}
