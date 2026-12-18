import { Activity, Building2, GraduationCap, HeartPulse, Landmark, type LucideIcon } from 'lucide-react';
import type { ServiceCategory } from '../types';

const categoryLook: Record<ServiceCategory, { icon: LucideIcon; tint: string; label: string }> = {
  Healthcare: { icon: HeartPulse, tint: 'bg-rose-50 text-rose-500', label: 'Healthcare' },
  Government: { icon: Landmark, tint: 'bg-violet-50 text-violet-600', label: 'Government' },
  Banking: { icon: Building2, tint: 'bg-emerald-50 text-emerald-600', label: 'Banking' },
  Education: { icon: GraduationCap, tint: 'bg-amber-50 text-amber-600', label: 'Education' },
};

export function CategoryMark({ category, size = 'md' }: { category: ServiceCategory; size?: 'sm' | 'md' | 'lg' }) {
  const look = categoryLook[category];
  const Icon = look.icon;
  const sizeClass = size === 'lg' ? 'h-12 w-12 rounded-2xl' : size === 'sm' ? 'h-8 w-8 rounded-[10px]' : 'h-10 w-10 rounded-xl';
  const iconSize = size === 'lg' ? 21 : size === 'sm' ? 15 : 18;
  return <span className={`inline-flex shrink-0 items-center justify-center ${sizeClass} ${look.tint}`}><Icon size={iconSize} /></span>;
}

export function StatusPill({ status, label }: { status: 'open' | 'paused' | 'busy' | 'waiting' | 'approaching' | 'called' | 'serving' | 'completed' | 'skipped' | 'cancelled' | 'neutral'; label?: string }) {
  const colors: Record<typeof status, string> = {
    open: 'bg-emerald-50 text-emerald-700', paused: 'bg-amber-50 text-amber-700', busy: 'bg-amber-50 text-amber-700',
    waiting: 'bg-blue-50 text-blue-700', approaching: 'bg-amber-50 text-amber-700', called: 'bg-violet-50 text-violet-700', serving: 'bg-violet-50 text-violet-700', completed: 'bg-emerald-50 text-emerald-700', skipped: 'bg-orange-50 text-orange-700', cancelled: 'bg-slate-100 text-slate-500', neutral: 'bg-slate-100 text-slate-600',
  };
  const text = label ?? (status === 'open' ? 'Open now' : status === 'busy' ? 'Busy' : status === 'approaching' ? 'Approaching' : status.charAt(0).toUpperCase() + status.slice(1));
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold ${colors[status]}`}><span className={`h-1.5 w-1.5 rounded-full ${status === 'open' ? 'animate-soft-pulse bg-emerald-500' : status === 'paused' || status === 'busy' ? 'bg-amber-500' : status === 'called' ? 'bg-violet-500' : 'bg-current opacity-60'}`} />{text}</span>;
}

export function MetricCard({ label, value, unit, delta, icon: Icon, tone = 'blue', footnote }: { label: string; value: string | number; unit?: string; delta?: string; icon: LucideIcon; tone?: 'blue' | 'green' | 'amber' | 'violet'; footnote?: string }) {
  const tint = { blue: 'bg-brand-50 text-brand-500', green: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600', violet: 'bg-violet-50 text-violet-600' }[tone];
  return <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:shadow-soft sm:p-5"><div className="flex items-start justify-between"><div className="text-xs font-semibold text-slate-500">{label}</div><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tint}`}><Icon size={17} /></span></div><div className="mt-3 flex items-baseline gap-1.5"><div className="font-display text-[29px] font-extrabold tracking-[-.055em] text-ink">{value}</div>{unit && <div className="text-xs font-medium text-slate-400">{unit}</div>}</div><div className="mt-2 flex items-center gap-1.5 text-[10px]">{delta && <span className="font-bold text-emerald-600"><Activity size={11} className="mr-0.5 inline" />{delta}</span>}<span className="text-slate-400">{footnote ?? ''}</span></div></div>;
}

export function formatMinutes(minutes: number): string {
  if (minutes <= 0) return 'Now';
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours} hr`;
}

export function shortTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(date);
}

export function RelativeTime({ iso }: { iso: string }) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  const text = seconds < 60 ? 'Just now' : seconds < 3600 ? `${Math.floor(seconds / 60)}m ago` : `${Math.floor(seconds / 3600)}h ago`;
  return <span>{text}</span>;
}
