import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, ArrowLeft, Bell, Building2, ChevronDown, CircleHelp, Clock3, LayoutDashboard, MapPin, Menu, Search, TicketCheck, X } from 'lucide-react';
import { Brand } from './components/Brand';
import { HomePage } from './components/HomePage';
import { OverviewView } from './components/OverviewView';
import { QueueBrowser } from './components/QueueBrowser';
import { TokenTracker } from './components/TokenTracker';
import { AdminConsole } from './components/AdminConsole';
import { AnalyticsView } from './components/AnalyticsView';
import { BookingModal } from './components/BookingModal';
import { Toast, type ToastMessage } from './components/Toast';
import { DEMO_STATE } from './data/demo';
import { bookToken, cancelToken, callNext, completeToken, simulateDemoStep, toggleCounter } from './lib/queue';
import { createQueueRepository } from './lib/repository';
import type { QueueState } from './types';

export type AppView = 'overview' | 'queues' | 'tokens' | 'analytics' | 'admin';
const navigation: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'queues', label: 'Find a queue', icon: Search },
  { id: 'tokens', label: 'My tokens', icon: TicketCheck },
  { id: 'analytics', label: 'Analytics', icon: Activity },
  { id: 'admin', label: 'Admin console', icon: Building2 },
];

export default function App() {
  const repository = useMemo(() => createQueueRepository(), []);
  const [queue, setQueue] = useState<QueueState>(DEMO_STATE);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<AppView | 'home'>('home');
  const [bookingCounter, setBookingCounter] = useState<string | null | undefined>(undefined);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [clock, setClock] = useState(Date.now());

  useEffect(() => {
    let mounted = true;
    void repository.load().then((saved) => { if (mounted) setQueue(saved); }).finally(() => { if (mounted) setReady(true); });
    const unsubscribe = repository.subscribe(() => {
      void repository.load().then((saved) => { if (mounted) setQueue(saved); });
    });
    const onExternalChange = () => { void repository.load().then((saved) => { if (mounted) setQueue(saved); }); };
    window.addEventListener('queueless:remote-change', onExternalChange);
    const liveTimer = window.setInterval(() => setClock(Date.now()), 5_000);
    const serviceTimer = window.setInterval(() => {
      setQueue((current) => simulateDemoStep(current));
    }, 45_000);
    return () => {
      mounted = false;
      unsubscribe();
      window.removeEventListener('queueless:remote-change', onExternalChange);
      window.clearInterval(liveTimer);
      window.clearInterval(serviceTimer);
    };
  }, [repository]);

  useEffect(() => {
    if (ready) void repository.save(queue);
  }, [queue, ready, repository]);

  const notify = useCallback((title: string, detail: string, tone: ToastMessage['tone'] = 'success', action?: ToastMessage['action']) => {
    setToast({ id: Date.now(), title, detail, tone, action });
  }, []);

  const openView = useCallback((next: AppView) => {
    setView(next);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const startBooking = useCallback((counterId?: string) => {
    setBookingCounter(counterId ?? null);
    setMobileNavOpen(false);
  }, []);

  const confirmBooking = useCallback((counterId: string, customerName: string) => {
    const next = bookToken(queue, { counterId, customerName });
    const bookedNumber = next.tokens.at(-1)?.number ?? '';
    setQueue(next);
    setBookingCounter(undefined);
    setView('tokens');
    notify(`${bookedNumber || 'Your token'} is reserved`, 'Your queue position is now being tracked.', 'success');
  }, [notify, queue]);

  const doCallNext = useCallback((counterId: string) => {
    const before = queue.tokens.filter((token) => token.counterId === counterId && token.status === 'waiting').length;
    setQueue((current) => callNext(current, counterId));
    if (before) notify('Next visitor called', 'The counter queue has been updated.');
    else notify('Queue is clear', 'There are no waiting tokens at this counter.', 'info');
  }, [queue.tokens, notify]);

  const doComplete = useCallback((tokenId: string) => {
    const token = queue.tokens.find((entry) => entry.id === tokenId);
    setQueue((current) => completeToken(current, tokenId));
    if (token) notify(`${token.number} completed`, 'Service totals and wait estimates have been updated.');
  }, [queue.tokens, notify]);

  const doCancel = useCallback((tokenId: string) => {
    const token = queue.tokens.find((entry) => entry.id === tokenId);
    setQueue((current) => cancelToken(current, tokenId));
    if (token) notify(`${token.number} cancelled`, 'The visitor has been removed from the active queue.', 'info');
  }, [queue.tokens, notify]);

  if (view === 'home') {
    return <>
      <HomePage queue={queue} onDashboard={() => openView('overview')} onBrowse={() => openView('queues')} onBook={startBooking} />
      {bookingCounter !== undefined && <BookingModal queue={queue} defaultCounterId={bookingCounter} onClose={() => setBookingCounter(undefined)} onConfirm={confirmBooking} />}
      {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
    </>;
  }

  return <div className="min-h-screen bg-canvas text-ink">
    {mobileNavOpen && <button className="fixed inset-0 z-40 bg-slate-950/35 md:hidden" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
    <aside className={`fixed inset-y-0 left-0 z-50 flex w-[254px] flex-col border-r border-slate-100 bg-white px-5 py-6 transition-transform duration-300 md:translate-x-0 ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="mb-9 flex items-center justify-between"><button onClick={() => setView('home')} aria-label="QueueLess home"><Brand /></button><button className="rounded-lg p-2 text-slate-500 md:hidden" onClick={() => setMobileNavOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
      <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.17em] text-slate-400">Workspace</div>
      <nav className="space-y-1">
        {navigation.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => openView(id)} className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition ${view === id ? 'bg-brand-50 text-brand-600' : 'text-slate-500 hover:bg-slate-50 hover:text-ink'}`}>
          <Icon size={17} strokeWidth={view === id ? 2.3 : 1.9} /><span className="flex-1">{label}</span>{id === 'tokens' && queue.tokens.filter((token) => token.origin === 'visitor' && (token.status === 'waiting' || token.status === 'called')).length > 0 && <span className="rounded-full bg-brand-500 px-1.5 py-0.5 text-[10px] text-white">{queue.tokens.filter((token) => token.origin === 'visitor' && (token.status === 'waiting' || token.status === 'called')).length}</span>}
        </button>)}
      </nav>
      <div className="mt-9 mb-3 px-3 text-[10px] font-bold uppercase tracking-[.17em] text-slate-400">Shortcuts</div>
      <button onClick={() => openView('queues')} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-slate-500 hover:bg-slate-50"><MapPin size={17} /> Nearby locations <span className="ml-auto text-[11px] text-slate-400">4</span></button>
      <div className="mt-auto rounded-2xl bg-[#f6f8ff] p-4">
        <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl bg-white text-brand-500 shadow-sm"><Clock3 size={18} /></div>
        <div className="text-sm font-bold text-ink">Need a hand?</div><p className="mt-1 text-xs leading-5 text-slate-500">Learn how to book and track your next visit.</p>
        <button onClick={() => notify('A smoother visit starts here', 'Find a location, choose a counter, then keep your token open in My tokens.', 'info')} className="mt-3 text-xs font-bold text-brand-600 hover:text-brand-700">View quick guide <span aria-hidden="true">→</span></button>
      </div>
      <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e7eefe] text-xs font-bold text-brand-700">MC</div>
        <div className="min-w-0 flex-1"><div className="truncate text-xs font-bold">Maya Chen</div><div className="text-[11px] text-slate-400">Visitor account · Demo</div></div><ChevronDown size={15} className="text-slate-400" />
      </div>
    </aside>

    <div className="min-h-screen md:pl-[254px]">
      <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between border-b border-slate-100 bg-white/90 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
        <div className="flex items-center gap-3"><button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden" aria-label="Open menu" onClick={() => setMobileNavOpen(true)}><Menu size={20} /></button><div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex"><span className="font-semibold text-slate-500">Workspace</span><span>/</span><span className="font-semibold text-ink">{navigation.find((item) => item.id === view)?.label}</span></div><button className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-slate-500 sm:hidden" onClick={() => setView('home')}><ArrowLeft size={15} /> QueueLess</button></div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700 sm:flex"><span className="h-1.5 w-1.5 animate-soft-pulse rounded-full bg-emerald-500" /> Live demo</div>
          <button onClick={() => setNoticeOpen((current) => !current)} aria-label="Notifications" className="relative rounded-xl p-2 text-slate-500 transition hover:bg-slate-50 hover:text-ink"><Bell size={18} /><span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-white bg-brand-500" /></button>
          <div className="hidden h-7 w-px bg-slate-100 sm:block" />
          <button onClick={() => notify('QueueLess quick guide', 'Choose a location, select a service counter, and reserve a digital token. Track your place in My tokens.', 'info')} className="hidden items-center gap-2 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-50 sm:flex"><CircleHelp size={16} /> Help</button>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e7eefe] text-[10px] font-bold text-brand-700">MC</div>
        </div>
        {noticeOpen && <div className="absolute right-5 top-[60px] z-50 w-[290px] rounded-2xl border border-slate-100 bg-white p-4 shadow-soft"><div className="flex items-center justify-between"><span className="text-sm font-bold">Notifications</span><button onClick={() => setNoticeOpen(false)} className="text-slate-400 hover:text-slate-700"><X size={15} /></button></div><div className="mt-3 rounded-xl bg-brand-50/70 p-3"><div className="text-xs font-bold text-ink">Your demo workspace is live</div><p className="mt-1 text-xs leading-5 text-slate-500">Queue changes update across your dashboard and admin console.</p></div></div>}
      </header>

      <main className="mx-auto max-w-[1510px] px-4 pb-10 pt-7 sm:px-7 sm:pt-8 lg:px-9">
        {view === 'overview' && <OverviewView queue={queue} clock={clock} onNavigate={openView} onBook={startBooking} />}
        {view === 'queues' && <QueueBrowser queue={queue} onBook={startBooking} />}
        {view === 'tokens' && <TokenTracker queue={queue} clock={clock} onCancel={doCancel} onFindQueues={() => openView('queues')} />}
        {view === 'analytics' && <AnalyticsView queue={queue} />}
        {view === 'admin' && <AdminConsole queue={queue} onCallNext={doCallNext} onComplete={doComplete} onCancel={doCancel} onToggleCounter={(id) => setQueue((current) => toggleCounter(current, id))} notify={notify} />}
      </main>
    </div>
    {bookingCounter !== undefined && <BookingModal queue={queue} defaultCounterId={bookingCounter} onClose={() => setBookingCounter(undefined)} onConfirm={confirmBooking} />}
    {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
  </div>;
}
