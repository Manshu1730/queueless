import { useEffect } from 'react';
import { CheckCircle2, Info, X, CircleAlert } from 'lucide-react';

export interface ToastMessage {
  id: number;
  title: string;
  detail: string;
  tone: 'success' | 'info' | 'error';
  action?: { label: string; onClick: () => void };
}

export function Toast({ message, onDismiss }: { message: ToastMessage; onDismiss: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, 4200);
    return () => window.clearTimeout(timer);
  }, [message.id, onDismiss]);
  const Icon = message.tone === 'success' ? CheckCircle2 : message.tone === 'error' ? CircleAlert : Info;
  return <div role="status" className="fixed bottom-5 right-4 z-[70] flex w-[min(410px,calc(100vw-2rem))] animate-rise-in items-start gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-[0_16px_50px_rgba(21,37,74,.18)] sm:bottom-7 sm:right-7"><span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${message.tone === 'success' ? 'bg-emerald-50 text-emerald-600' : message.tone === 'error' ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-brand-500'}`}><Icon size={17} /></span><div className="min-w-0 flex-1"><div className="text-sm font-bold text-ink">{message.title}</div><p className="mt-1 text-xs leading-5 text-slate-500">{message.detail}</p>{message.action && <button onClick={() => { message.action?.onClick(); onDismiss(); }} className="mt-2 text-xs font-bold text-brand-600">{message.action.label}</button>}</div><button onClick={onDismiss} aria-label="Dismiss notification" className="rounded-md p-1 text-slate-400 hover:bg-slate-50"><X size={15} /></button></div>;
}
