import { useMemo, useState } from 'react';
import { ArrowRight, Clock3, MapPin, Search, SlidersHorizontal, Star, Users } from 'lucide-react';
import type { QueueState } from '../types';
import { getEstimatedWait, getNowServing, getWaitingCount } from '../lib/queue';
import { CategoryMark, StatusPill, formatMinutes } from './Shared';

const categories = ['All services', 'Healthcare', 'Government', 'Banking', 'Education'] as const;
type Filter = typeof categories[number];

export function QueueBrowser({ queue, onBook }: { queue: QueueState; onBook: (counterId?: string) => void }) {
  const [filter, setFilter] = useState<Filter>('All services');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'wait' | 'rating'>('wait');
  const locations = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    const filtered = queue.locations.filter((location) => (filter === 'All services' || location.category === filter) && (!normalized || `${location.name} ${location.area} ${location.address} ${location.category}`.toLowerCase().includes(normalized)));
    return filtered.sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      const wait = (locationId: string) => queue.counters.filter((counter) => counter.locationId === locationId).reduce((sum, counter) => sum + getEstimatedWait(queue, counter.id), 0);
      return wait(a.id) - wait(b.id);
    });
  }, [queue, filter, search, sortBy]);
  const totalWaiting = queue.tokens.filter((token) => token.status === 'waiting').length;

  return <div className="animate-rise-in">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-2 text-xs font-semibold text-slate-400">Your city, at a glance</div><h1 className="font-display text-[29px] font-extrabold tracking-[-.05em] text-ink sm:text-[32px]">Find a queue</h1><p className="mt-1.5 text-sm text-slate-500">Choose a service. We’ll keep your place in line.</p></div><div className="flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-2 text-[11px] font-bold text-emerald-700"><span className="h-1.5 w-1.5 animate-soft-pulse rounded-full bg-emerald-500" /> {queue.locations.length} locations live</div></div>
    <div className="mt-6 grid gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-card md:grid-cols-[1fr_auto] md:items-center"><label className="relative block"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search a location, service or area…" className="h-11 w-full rounded-xl border border-slate-100 bg-slate-50/70 pl-10 pr-4 text-xs font-medium text-ink outline-none transition placeholder:text-slate-400 focus:border-brand-200 focus:bg-white focus:ring-4 focus:ring-brand-50" /></label><div className="flex items-center gap-2"><span className="hidden text-[10px] font-bold text-slate-400 md:inline">Sort:</span><button onClick={() => setSortBy((value) => value === 'wait' ? 'rating' : 'wait')} className="flex h-10 items-center gap-2 rounded-xl border border-slate-100 px-3 text-[10px] font-bold text-slate-600 hover:bg-slate-50"><SlidersHorizontal size={14} />{sortBy === 'wait' ? 'Shortest wait' : 'Top rated'}</button></div><div className="flex gap-2 overflow-x-auto pb-1 md:col-span-2 md:pb-0">{categories.map((category) => <button key={category} onClick={() => setFilter(category)} className={`shrink-0 rounded-full px-3.5 py-2 text-[10px] font-bold transition ${filter === category ? 'bg-brand-500 text-white shadow-sm' : 'bg-slate-50 text-slate-500 hover:bg-brand-50 hover:text-brand-600'}`}>{category}</button>)}</div></div>
    <div className="mb-3 mt-6 flex items-center justify-between"><div className="text-xs font-bold text-ink">Nearby services <span className="ml-1 font-medium text-slate-400">({locations.length})</span></div><div className="inline-flex items-center gap-1.5 text-[10px] text-slate-400"><Users size={12} /> {totalWaiting} people in queues right now</div></div>
    {locations.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-16 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400"><Search size={19} /></div><div className="mt-4 text-sm font-bold text-ink">No matching locations</div><div className="mt-1 text-xs text-slate-400">Try another area or clear the service filter.</div><button onClick={() => { setSearch(''); setFilter('All services'); }} className="mt-4 text-xs font-bold text-brand-600">Clear filters</button></div> : <div className="grid gap-4 xl:grid-cols-2">{locations.map((location) => {
      const counters = queue.counters.filter((counter) => counter.locationId === location.id);
      const waiting = counters.reduce((sum, counter) => sum + getWaitingCount(queue, counter.id), 0);
      const average = Math.round(counters.reduce((sum, counter) => sum + getEstimatedWait(queue, counter.id), 0) / Math.max(counters.length, 1));
      const isOpen = counters.some((counter) => counter.status === 'open');
      return <article key={location.id} className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-soft"><div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5"><CategoryMark category={location.category} size="lg" /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-bold text-ink">{location.name}</h2><StatusPill status={isOpen ? (waiting >= 10 ? 'busy' : 'open') : 'paused'} label={isOpen ? (waiting >= 10 ? 'Busy right now' : 'Open') : 'Closed'} /></div><div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400"><span className="inline-flex items-center gap-1"><MapPin size={11} /> {location.area}</span><span className="inline-flex items-center gap-1"><Star size={11} className="fill-amber-400 text-amber-400" /> {location.rating.toFixed(1)}</span><span>Until {location.openUntil}</span></div><p className="mt-1 truncate text-[10px] text-slate-400">{location.address}</p></div><div className="flex items-center gap-4 rounded-xl bg-slate-50 px-3 py-2 sm:block sm:bg-transparent sm:px-0 sm:py-0 sm:text-right"><div><div className="text-[9px] font-semibold text-slate-400">Estimated wait</div><div className="font-display text-xl font-extrabold tracking-tight text-ink">{formatMinutes(average)}</div></div><div className="text-[10px] font-semibold text-slate-400 sm:mt-1">{waiting} in line</div></div></div>
        <div className="border-t border-slate-50 px-4 py-3 sm:px-5"><div className="mb-2 flex items-center justify-between"><div className="text-[10px] font-bold text-slate-500">Choose a service</div><div className="text-[9px] text-slate-400">{counters.length} counters</div></div><div className="space-y-2">{counters.map((counter) => {
            const wait = getEstimatedWait(queue, counter.id);
            const serving = getNowServing(queue, counter.id);
            const count = getWaitingCount(queue, counter.id);
            return <div key={counter.id} className="flex flex-col gap-2 rounded-xl bg-[#f8faff] px-3 py-3 sm:flex-row sm:items-center"><div className="min-w-0 flex-1"><div className="truncate text-[11px] font-bold text-ink">{counter.service}</div><div className="mt-1 flex flex-wrap items-center gap-2 text-[9px] text-slate-400"><span>{counter.label}</span><span className="h-1 w-1 rounded-full bg-slate-300" /><span>{count} waiting</span><span className="h-1 w-1 rounded-full bg-slate-300" /><span>Now serving {serving?.number ?? '—'}</span></div></div><div className="flex items-center justify-between gap-3 sm:justify-end"><span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-600"><Clock3 size={12} className="text-brand-500" /> ~{formatMinutes(wait)}</span><button disabled={counter.status === 'paused'} onClick={() => onBook(counter.id)} className="inline-flex items-center justify-center rounded-lg bg-brand-500 px-3 py-2 text-[10px] font-bold text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400">{counter.status === 'paused' ? 'Paused' : 'Take token'} <ArrowRight size={12} className="ml-1" /></button></div></div>;
          })}</div></div>
      </article>;
    })}</div>}
    <div className="mt-5 flex items-start gap-2 rounded-xl bg-amber-50/70 px-4 py-3 text-[10px] leading-5 text-amber-800"><Clock3 size={14} className="mt-0.5 shrink-0" />Estimated waits are based on current queue length and typical service times. They’re a helpful guide, not a guaranteed appointment time.</div>
  </div>;
}
