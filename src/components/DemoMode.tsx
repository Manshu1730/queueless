import { ArrowRight, Check, CirclePlay, RotateCcw, Users, UserRound, ShieldCheck, BarChart3, QrCode, Clock3 } from 'lucide-react';
import type { QueueState } from '../types';
import { getEstimatedWait, getQueuePosition, getWaitingCount } from '../lib/queue';
import { JUDGE_TOKEN_NUMBER, JUDGE_COUNTER_ID } from '../lib/judgeDemo';
import type { AppView } from '../App';

const stages = ['Token generated', 'Customer tracking', 'Call next', 'Your turn', 'Service complete', 'Live analytics'];

export function DemoMode({ queue, onReset, onOpen }: { queue: QueueState; onReset: () => void; onOpen: (view: AppView) => void }) {
  const counter = queue.counters.find((item) => item.id === JUDGE_COUNTER_ID)!;
  const token = queue.tokens.find((item) => item.number === JUDGE_TOKEN_NUMBER && item.counterId === JUDGE_COUNTER_ID);
  const location = queue.locations.find((item) => item.id === counter?.locationId);
  const position = token ? getQueuePosition(queue, token.id) : null;
  const ahead = position === null ? 0 : Math.max(0, position - 1);
  const wait = token ? getEstimatedWait(queue, counter.id, token.id) : 0;
  const waiting = getWaitingCount(queue, counter.id);
  const status = token?.status ?? 'not booked';
  const currentStage = token?.status === 'completed' ? 5 : token?.status === 'called' || token?.status === 'serving' ? 3 : token ? Math.max(1, 3 - ahead) : 0;

  return <div className="animate-rise-in space-y-5">
    <div className="overflow-hidden rounded-[24px] bg-gradient-to-br from-[#192b55] via-[#223b77] to-[#315ef7] p-5 text-white shadow-[0_15px_45px_rgba(30,55,115,.16)] sm:p-7"><div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center"><div><div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.14em]"><CirclePlay size={13} /> Hackathon live demo</div><h1 className="mt-4 font-display text-3xl font-extrabold tracking-[-.05em] sm:text-[38px]">The H-141 journey</h1><p className="mt-2 max-w-[600px] text-sm leading-6 text-blue-100/80">Follow one visitor from booking to completed service. Customer, admin and analytics views all read the same live demo state.</p></div><div className="flex gap-2"><button onClick={onReset} className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-[11px] font-bold hover:bg-white/15"><RotateCcw size={14} /> Reset demo</button><button onClick={() => onOpen('tokens')} className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[11px] font-bold text-brand-700 hover:bg-blue-50"><UserRound size={14} /> Customer view</button></div></div></div>

    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(310px,.8fr)]">
      <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-card sm:p-6"><div className="flex items-center justify-between"><div><div className="text-[10px] font-bold uppercase tracking-[.14em] text-brand-500">Demo walkthrough</div><h2 className="mt-1 text-sm font-bold text-ink">Six steps, one shared queue</h2></div><button onClick={() => onOpen('admin')} className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-3 py-2 text-[10px] font-bold text-slate-600 hover:bg-brand-50 hover:text-brand-600"><ShieldCheck size={13} /> Admin console</button></div>
        <div className="mt-6 space-y-3">{stages.map((stage, index) => { const complete = index < currentStage || token?.status === 'completed'; const active = index === currentStage && token?.status !== 'completed'; return <div key={stage} className="flex items-start gap-3"><div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${complete ? 'bg-emerald-50 text-emerald-600' : active ? 'bg-brand-500 text-white' : 'bg-slate-50 text-slate-400'}`}>{complete ? <Check size={13} /> : index + 1}</div><div className="flex-1"><div className={`text-xs font-bold ${active ? 'text-brand-700' : 'text-ink'}`}>{stage}</div><div className="mt-0.5 text-[10px] text-slate-400">{[
          'H-141 is booked behind four people at General Consultation.',
          'Position and wait estimates recalculate from the same queue.',
          'Use Call next in Admin. Each click advances one FIFO visitor.',
          'When H-141 is called, the customer status and alert update.',
          'Complete service in Admin and see queue and service totals update.',
          'Open Analytics to review counts from this controlled demo dataset.',
        ][index]}</div></div></div>; })}</div>
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4"><button onClick={() => onOpen('admin')} className="rounded-xl bg-brand-500 px-4 py-2.5 text-[10px] font-bold text-white hover:bg-brand-600">Open admin desk <ArrowRight size={12} className="ml-1 inline" /></button><button onClick={() => onOpen('analytics')} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[10px] font-bold text-slate-600 hover:border-brand-200 hover:text-brand-600"><BarChart3 size={13} className="mr-1.5 inline" />Analytics</button></div>
      </section>

      <aside className="space-y-4"><section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-card"><div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-500"><Users size={20} /></div><div className="min-w-0 flex-1"><div className="truncate text-sm font-bold text-ink">{location?.name}</div><div className="mt-1 text-[10px] text-slate-400">{location?.area} · {counter?.service}</div></div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-bold text-emerald-700">LIVE</span></div><div className="mt-4 grid grid-cols-2 gap-2"><div className="rounded-xl bg-slate-50 p-3"><div className="text-[9px] text-slate-400">Demo token</div><div className="mt-1 font-display text-xl font-extrabold text-brand-600">{token?.number ?? 'H-141'}</div></div><div className="rounded-xl bg-slate-50 p-3"><div className="text-[9px] text-slate-400">Status</div><div className="mt-1 text-sm font-extrabold capitalize text-ink">{status}</div></div><div className="rounded-xl bg-slate-50 p-3"><div className="text-[9px] text-slate-400">Position</div><div className="mt-1 text-sm font-extrabold text-ink">{position ? `#${position}` : token?.status === 'completed' ? 'Done' : '—'}</div></div><div className="rounded-xl bg-slate-50 p-3"><div className="text-[9px] text-slate-400">Estimated wait</div><div className="mt-1 text-sm font-extrabold text-ink">{wait} min</div></div></div><div className="mt-3 flex items-center justify-between rounded-xl border border-brand-100 bg-brand-50/50 px-3 py-2.5 text-[10px]"><span className="inline-flex items-center gap-1.5 text-slate-500"><Users size={12} />{ahead} people ahead · {waiting} waiting</span><span className="inline-flex items-center gap-1 font-semibold text-brand-600"><QrCode size={12} />QR ready</span></div></section>
        <section className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4"><div className="flex items-center gap-2 text-xs font-bold text-amber-900"><Clock3 size={14} />Judge script shortcut</div><p className="mt-1.5 text-[10px] leading-5 text-amber-900/75">Start at H-141 (position 5, four ahead). In Admin, click <strong>Call next</strong> once per visitor until H-141 is called, then complete service.</p><button onClick={onReset} className="mt-2 text-[10px] font-bold text-amber-900 underline decoration-amber-300 underline-offset-2">Reset to the beginning</button></section></aside>
    </div>
  </div>;
}
