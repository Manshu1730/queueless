import { useMemo, useState } from 'react';
import { Activity, Clock3, Download, Filter, TrendingUp, Users, Zap } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { QueueState } from '../types';
import { calculateQueueAnalytics, getCounterSummary } from '../lib/queue';
import { MetricCard, formatMinutes } from './Shared';

type Range = 'Today' | '7 days' | '30 days';

function hourLabel(hour: number) { return new Date(2000, 0, 1, hour).toLocaleTimeString([], { hour: 'numeric' }); }

export function AnalyticsView({ queue }: { queue: QueueState }) {
  const [range, setRange] = useState<Range>('Today');
  const [metric, setMetric] = useState<'wait' | 'arrivals'>('wait');
  const stats = useMemo(() => calculateQueueAnalytics(queue), [queue]);
  const fromTime = useMemo(() => {
    const now = new Date();
    if (range === 'Today') return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return now.getTime() - (range === '7 days' ? 7 : 30) * 24 * 60 * 60_000;
  }, [range, queue.updatedAt]);
  const inRange = useMemo(() => queue.tokens.filter((token) => Date.parse(token.createdAt) >= fromTime), [queue.tokens, fromTime]);
  const chartData = useMemo(() => {
    const buckets = new Map<string, { label: string; arrivals: number; waitTotal: number; waitCount: number }>();
    if (range === 'Today') {
      const today = new Date();
      for (let hour = 8; hour <= Math.max(16, today.getHours()); hour++) { const label = hourLabel(hour); buckets.set(label, { label, arrivals: 0, waitTotal: 0, waitCount: 0 }); }
      for (const token of inRange) {
        const label = hourLabel(new Date(token.createdAt).getHours());
        const bucket = buckets.get(label) ?? { label, arrivals: 0, waitTotal: 0, waitCount: 0 };
        bucket.arrivals++;
        if (token.calledAt) { bucket.waitTotal += Math.max(0, (Date.parse(token.calledAt) - Date.parse(token.createdAt)) / 60_000); bucket.waitCount++; }
        buckets.set(label, bucket);
      }
    } else {
      for (const token of inRange) {
        const date = new Date(token.createdAt); const label = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
        const bucket = buckets.get(label) ?? { label, arrivals: 0, waitTotal: 0, waitCount: 0 };
        bucket.arrivals++;
        if (token.calledAt) { bucket.waitTotal += Math.max(0, (Date.parse(token.calledAt) - Date.parse(token.createdAt)) / 60_000); bucket.waitCount++; }
        buckets.set(label, bucket);
      }
    }
    return [...buckets.values()].map((bucket) => ({ label: bucket.label, arrivals: bucket.arrivals, wait: bucket.waitCount ? Math.round(bucket.waitTotal / bucket.waitCount) : 0 }));
  }, [inRange, range]);
  const peak = useMemo(() => {
    const counts = new Map<number, number>();
    for (const token of inRange) { const hour = new Date(token.createdAt).getHours(); counts.set(hour, (counts.get(hour) ?? 0) + 1); }
    const peakHour = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    return peakHour ? { label: hourLabel(peakHour[0]), visitors: peakHour[1] } : null;
  }, [inRange]);
  const categoryStats = useMemo(() => {
    const colors: Record<string, string> = { Healthcare: '#315ef7', Government: '#8b68e8', Banking: '#23b98a', Education: '#f4ad42' };
    const counts = new Map<string, number>();
    for (const token of queue.tokens.filter((entry) => entry.status === 'completed')) {
      const counter = queue.counters.find((entry) => entry.id === token.counterId);
      const place = queue.locations.find((entry) => entry.id === counter?.locationId);
      if (place) counts.set(place.category, (counts.get(place.category) ?? 0) + 1);
    }
    return [...counts.entries()].map(([name, visitors]) => ({ name, short: name === 'Healthcare' ? 'Health' : name === 'Government' ? 'Civic' : name, visitors, color: colors[name] ?? '#94a3b8' }));
  }, [queue.tokens, queue.counters, queue.locations]);
  const topCounters = useMemo(() => queue.counters.map((counter) => ({ counter, location: queue.locations.find((entry) => entry.id === counter.locationId), waiting: getCounterSummary(queue, counter).waiting, wait: getCounterSummary(queue, counter).waitMinutes, completed: queue.tokens.filter((token) => token.counterId === counter.id && token.status === 'completed').length })).sort((a, b) => b.completed - a.completed).slice(0, 5), [queue]);

  return <div className="animate-rise-in">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="mb-2 text-xs font-semibold text-slate-400">Understand the rhythm</div><h1 className="font-display text-[29px] font-extrabold tracking-[-.05em] text-ink sm:text-[32px]">Analytics</h1><p className="mt-1.5 text-sm text-slate-500">Calculated from recorded queue tokens and service timestamps.</p></div><button onClick={() => window.print()} className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[10px] font-bold text-slate-600 transition hover:border-brand-200 hover:text-brand-600"><Download size={14} className="mr-1.5" />Export report</button></div>
    <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4"><MetricCard label="Visitors recorded" value={stats.totalVisitors.toLocaleString()} footnote="tokens in current dataset" icon={Users} tone="blue" /><MetricCard label="Average wait" value={formatMinutes(stats.averageWaitingMins)} footnote="active token estimates" icon={Clock3} tone="green" /><MetricCard label="Peak arrival" value={peak?.label ?? '—'} footnote={peak ? `${peak.visitors} recorded arrivals` : 'no arrivals in range'} icon={Zap} tone="amber" /><MetricCard label="Active queue" value={stats.activeTokens} footnote="waiting, called or serving" icon={Activity} tone="violet" /></div>
    <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-3"><MetricCard label="Completed services" value={stats.completedServices.toLocaleString()} footnote="from completed tokens" icon={Users} tone="green" /><MetricCard label="Average service" value={`${stats.averageServiceMins} min`} footnote="observed where timestamps exist" icon={Clock3} tone="blue" /><MetricCard label="Counter utilization" value={`${stats.counterUtilization}%`} footnote="observed active service time" icon={Activity} tone="amber" /></div>
    <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(280px,.85fr)]">
      <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-card sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-sm font-bold text-ink">Queue activity</h2><p className="mt-1 text-[10px] text-slate-400">Recorded arrivals and mean booking-to-call time</p></div><div className="flex flex-wrap items-center gap-2"><div className="flex rounded-lg bg-slate-50 p-1">{(['Today', '7 days', '30 days'] as Range[]).map((item) => <button key={item} onClick={() => setRange(item)} className={`rounded-md px-2.5 py-1.5 text-[9px] font-bold ${range === item ? 'bg-white text-ink shadow-sm' : 'text-slate-400 hover:text-slate-600'}`}>{item}</button>)}</div><button onClick={() => setMetric((value) => value === 'wait' ? 'arrivals' : 'wait')} className="flex items-center gap-1.5 rounded-lg border border-slate-100 px-2.5 py-2 text-[9px] font-bold text-slate-500"><Filter size={11} />{metric === 'wait' ? 'Mean wait' : 'Arrivals'}</button></div></div>
      <div className="mt-5 h-[260px]"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 5, left: -18, bottom: 0 }}><defs><linearGradient id="metricFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={metric === 'wait' ? '#315ef7' : '#23b98a'} stopOpacity={0.17} /><stop offset="100%" stopColor={metric === 'wait' ? '#315ef7' : '#23b98a'} stopOpacity={0.01} /></linearGradient></defs><CartesianGrid vertical={false} stroke="#edf1f7" strokeDasharray="3 5" /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#96a1b3' }} dy={9} /><YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: '#96a1b3' }} /><Tooltip contentStyle={{ border: '1px solid #edf1f7', borderRadius: 12, boxShadow: '0 8px 26px rgba(29,54,105,.09)', fontSize: 11 }} formatter={(value: number) => metric === 'wait' ? [`${value} min`, 'Mean wait'] : [value, 'Arrivals']} /><Area type="monotone" dataKey={metric} stroke={metric === 'wait' ? '#315ef7' : '#23b98a'} strokeWidth={2.5} fill="url(#metricFill)" activeDot={{ r: 4 }} /></AreaChart></ResponsiveContainer></div><div className="mt-2 flex items-center justify-between border-t border-slate-50 pt-3 text-[9px] text-slate-400"><span>{range} · local timestamps · {inRange.length} recorded tokens</span><span className="inline-flex items-center gap-1 text-slate-500"><TrendingUp size={11} />Data from this queue dataset</span></div></section>
      <section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-card sm:p-5"><div><h2 className="text-sm font-bold text-ink">Completed service mix</h2><p className="mt-1 text-[10px] text-slate-400">Grouped by location category</p></div><div className="mt-4 h-[188px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={categoryStats} layout="vertical" margin={{ top: 0, right: 15, left: 0, bottom: 0 }}><CartesianGrid horizontal={false} stroke="#edf1f7" strokeDasharray="3 5" /><XAxis type="number" hide /><YAxis dataKey="short" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#76849b' }} width={65} /><Tooltip cursor={{ fill: '#f8faff' }} contentStyle={{ border: '1px solid #edf1f7', borderRadius: 12, fontSize: 11 }} /><Bar dataKey="visitors" radius={[0, 6, 6, 0]} barSize={18}>{categoryStats.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Bar></BarChart></ResponsiveContainer></div><div className="mt-2 space-y-2">{categoryStats.map((entry) => <div key={entry.name} className="flex items-center justify-between text-[10px]"><span className="flex items-center gap-2 text-slate-500"><span className="h-2 w-2 rounded-full" style={{ background: entry.color }} />{entry.name}</span><span className="font-bold text-ink">{entry.visitors}</span></div>)}{categoryStats.length === 0 && <p className="py-5 text-center text-[10px] text-slate-400">Complete tokens to populate service mix.</p>}</div></section>
    </div>
    <div className="mt-5 grid gap-4 xl:grid-cols-[minmax(0,1.25fr)_minmax(300px,.9fr)]"><section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-card sm:p-5"><div className="flex items-center justify-between"><div><h2 className="text-sm font-bold text-ink">Arrivals by hour</h2><p className="mt-1 text-[10px] text-slate-400">Observed booking times in the selected range</p></div><span className="rounded-full bg-amber-50 px-2.5 py-1 text-[9px] font-bold text-amber-700">Peak {peak?.label ?? 'not available'}</span></div><div className="mt-5 h-[185px]"><ResponsiveContainer width="100%" height="100%"><BarChart data={chartData} margin={{ top: 4, right: 2, left: -20, bottom: 0 }}><CartesianGrid vertical={false} stroke="#edf1f7" strokeDasharray="3 5" /><XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 9, fill: '#96a1b3' }} dy={8} /><YAxis tickLine={false} axisLine={false} tick={{ fontSize: 9, fill: '#96a1b3' }} /><Tooltip contentStyle={{ border: '1px solid #edf1f7', borderRadius: 12, fontSize: 10 }} /><Bar dataKey="arrivals" name="Recorded arrivals" radius={[5, 5, 0, 0]} barSize={21} fill="#315ef7" /></BarChart></ResponsiveContainer></div><div className="flex items-start gap-2 rounded-xl bg-[#f8faff] px-3.5 py-3 text-[10px] leading-5 text-slate-500"><Clock3 size={13} className="mt-0.5 shrink-0 text-brand-500" /><span>Only persisted queue tokens are counted. Seed/demo activity is a controlled sample, not production traffic.</span></div></section><section className="rounded-2xl border border-slate-100 bg-white p-4 shadow-card sm:p-5"><div className="flex items-center justify-between"><div><h2 className="text-sm font-bold text-ink">Counters</h2><p className="mt-1 text-[10px] text-slate-400">Ranked by completed tokens in dataset</p></div></div><div className="mt-3 divide-y divide-slate-50">{topCounters.map(({ counter, location: place, waiting, wait, completed }, index) => <div key={counter.id} className="flex items-center gap-2.5 py-3"><span className={`flex h-7 w-7 items-center justify-center rounded-lg text-[9px] font-extrabold ${index === 0 ? 'bg-brand-50 text-brand-600' : 'bg-slate-50 text-slate-400'}`}>{String(index + 1).padStart(2, '0')}</span><span className="min-w-0 flex-1"><span className="block truncate text-[10px] font-bold text-ink">{counter.service}</span><span className="mt-0.5 block truncate text-[9px] text-slate-400">{place?.shortName}</span></span><span className="text-right"><span className="block text-[10px] font-bold text-ink">{completed} completed</span><span className="mt-0.5 block text-[9px] text-slate-400">{waiting} waiting · ~{formatMinutes(wait)}</span></span></div>)}</div></section></div>
  </div>;
}
