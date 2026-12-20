import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowLeft, Bell, Building2, ChevronDown, CircleHelp, Clock3, LayoutDashboard, MapPin, Menu, Search, TicketCheck, X, Sparkles } from 'lucide-react';
import { Brand } from './components/Brand';
import { HomePage } from './components/HomePage';
import { OverviewView } from './components/OverviewView';
import { QueueBrowser } from './components/QueueBrowser';
import { TokenTracker } from './components/TokenTracker';
import { AdminConsole } from './components/AdminConsole';
import { AnalyticsView } from './components/AnalyticsView';
import { DemoMode } from './components/DemoMode';
import { createJudgeDemoState } from './lib/judgeDemo';
import { QrScannerModal } from './components/QrScannerModal';
import { BookingModal } from './components/BookingModal';
import { Toast, type ToastMessage } from './components/Toast';
import { DEMO_STATE } from './data/demo';
import { bookToken, cancelToken, callNext, completeToken, markApproaching, simulateDemoStep, skipToken, startService, toggleCounter } from './lib/queue';
import { createQueueRepository } from './lib/repository';
import type { QueueState } from './types';
import type { QueueRole } from './lib/permissions';
import { canAccessView } from './lib/permissions';

export type AppView = 'overview' | 'queues' | 'tokens' | 'analytics' | 'admin' | 'demo';
const navigation: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'queues', label: 'Find a queue', icon: Search },
  { id: 'tokens', label: 'My tokens', icon: TicketCheck },
  { id: 'analytics', label: 'Analytics', icon: Activity },
  { id: 'admin', label: 'Admin console', icon: Building2 },
  { id: 'demo', label: 'Live demo mode', icon: Sparkles },
];

export default function App() {
  const repository = useMemo(() => createQueueRepository(), []);
  const [queue, setQueue] = useState<QueueState>(DEMO_STATE);
  const [ready, setReady] = useState(false);
  const [authorized, setAuthorized] = useState(repository.mode === 'browser demo');
  const [role, setRole] = useState<QueueRole>(() => repository.mode === 'browser demo' ? ((localStorage.getItem('qnova-demo-role') as QueueRole | null) ?? 'visitor') : 'staff');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [persistenceError, setPersistenceError] = useState('');
  const [view, setView] = useState<AppView | 'home'>('home');
  const [bookingCounter, setBookingCounter] = useState<string | null | undefined>(undefined);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [clock, setClock] = useState(Date.now());
  const [scannerOpen, setScannerOpen] = useState(false);
  const [browserNotifications, setBrowserNotifications] = useState(() => localStorage.getItem('queueless-browser-notifications') === 'true');
  const seenNotifications = useRef(new Set<string>());
  const notificationHistoryReady = useRef(false);
  const unreadCount = (queue.notifications ?? []).filter((item) => !item.readAt).length;

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const access = await repository.hasStaffAccess();
        const assignedRole = await repository.getRole();
        if (repository.mode === 'Supabase' && assignedRole) setRole(assignedRole);
        if (!access) { if (mounted) { setAuthorized(false); setReady(true); } return; }
        const saved = await repository.load();
        if (mounted) { setAuthorized(true); setQueue(saved); setPersistenceError(''); setReady(true); }
      } catch (error) { if (mounted) { setAuthorized(repository.mode === 'browser demo'); setPersistenceError(error instanceof Error ? error.message : 'Queue storage could not be reached.'); setReady(true); } }
    };
    void load();
    const unsubscribeAuth = repository.subscribeAuth(() => { setReady(false); void load(); });
    const unsubscribe = repository.subscribe(() => {
      if (mounted && authorized) void repository.load().then((saved) => { if (mounted) setQueue(saved); }).catch((error) => setPersistenceError(error instanceof Error ? error.message : 'Queue sync failed.'));
    });
    const onExternalChange = () => { if (authorized) void repository.load().then((saved) => { if (mounted) setQueue(saved); }).catch((error) => setPersistenceError(error instanceof Error ? error.message : 'Queue sync failed.')); };
    window.addEventListener('queueless:remote-change', onExternalChange);
    const liveTimer = window.setInterval(() => setClock(Date.now()), 5_000);
    const serviceTimer = window.setInterval(() => {
      setQueue((current) => current.demoMode ? current : simulateDemoStep(current));
    }, 45_000);
    return () => {
      mounted = false;
      unsubscribeAuth();
      unsubscribe();
      window.removeEventListener('queueless:remote-change', onExternalChange);
      window.clearInterval(liveTimer);
      window.clearInterval(serviceTimer);
    };
  }, [repository, authorized]);

  useEffect(() => {
    if (ready && authorized) void repository.save(queue).then(() => setPersistenceError('')).catch((error) => setPersistenceError(error instanceof Error ? error.message : 'Queue changes could not be saved.'));
  }, [queue, ready, authorized, repository]);

  const submitSignIn = useCallback(async (event: React.FormEvent) => {
    event.preventDefault(); setAuthBusy(true); setAuthError('');
    try { await repository.signIn(authEmail.trim(), authPassword); setAuthorized(true); setReady(false); const saved = await repository.load(); setQueue(saved); setPersistenceError(''); setReady(true); setAuthPassword(''); }
    catch (error) { setAuthError(error instanceof Error ? error.message : 'Sign-in failed.'); }
    finally { setAuthBusy(false); }
  }, [repository, authEmail, authPassword]);

  useEffect(() => {
    if (!ready) return;
    const approaching = queue.tokens.find((token) => token.status === 'waiting' && token.origin === 'visitor' && queue.tokens.filter((other) => other.counterId === token.counterId && (other.status === 'waiting' || other.status === 'approaching') && other.createdAt < token.createdAt).length < 2);
    if (approaching) setQueue((current) => markApproaching(current, approaching.id));
  }, [queue, ready]);

  useEffect(() => {
    if (!ready) return;
    const notifications = queue.notifications ?? [];
    if (!notificationHistoryReady.current) {
      notifications.forEach((item) => seenNotifications.current.add(item.id));
      notificationHistoryReady.current = true;
      return;
    }
    for (const item of notifications) {
      if (seenNotifications.current.has(item.id)) continue;
      seenNotifications.current.add(item.id);
      if (browserNotifications && 'Notification' in window && Notification.permission === 'granted') new Notification(item.title, { body: item.detail, tag: item.id });
    }
  }, [queue.notifications, browserNotifications, ready]);

  const notify = useCallback((title: string, detail: string, tone: ToastMessage['tone'] = 'success', action?: ToastMessage['action']) => {
    setToast({ id: Date.now(), title, detail, tone, action });
  }, []);

  const openView = useCallback((next: AppView) => {
    if (!canAccessView(role, next)) { notify('Access restricted', 'This view is not available for the selected account role.', 'error'); return; }
    setView(next);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [role, notify]);

  const startBooking = useCallback((counterId?: string) => {
    if (!canAccessView(role, 'queues') || (role === 'staff')) { notify('Booking unavailable', 'Staff accounts process queues; visitor or admin demo roles can book.', 'info'); return; }
    setBookingCounter(counterId ?? null);
    setMobileNavOpen(false);
  }, [role, notify]);

  const confirmBooking = useCallback((counterId: string, customerName: string) => {
    if (role === 'staff') { setBookingCounter(undefined); return; }
    const next = bookToken(queue, { counterId, customerName });
    if (next === queue) {
      setBookingCounter(undefined);
      notify('Booking not created', 'This visitor already has an active token for that counter, or the counter is paused.', 'info');
      return;
    }
    const bookedNumber = next.tokens.at(-1)?.number ?? '';
    setQueue(next);
    setBookingCounter(undefined);
    setView('tokens');
    notify(`${bookedNumber || 'Your token'} is reserved`, 'Your queue position is now being tracked.', 'success');
  }, [notify, queue, role]);

  const doCallNext = useCallback((counterId: string) => {
    if (!canAccessView(role, 'admin')) return;
    const before = queue.tokens.filter((token) => token.counterId === counterId && token.status === 'waiting').length;
    setQueue((current) => callNext(current, counterId));
    if (before) notify('Next visitor called', 'The counter queue has been updated.');
    else notify('Queue is clear', 'There are no waiting tokens at this counter.', 'info');
  }, [queue.tokens, notify, role]);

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

  const doScanResult = useCallback(async (value: string) => {
    try {
      const result = await repository.validateQr(queue, value);
      if (result.valid) { setQueue(result.state); setScannerOpen(false); notify('QR checked in', result.message); }
      else notify('QR validation failed', result.message, 'error');
    } catch (error) { notify('QR validation unavailable', error instanceof Error ? error.message : 'Could not validate the token.', 'error'); }
  }, [queue, repository, notify]);

  const markNotificationsRead = useCallback(() => setQueue((current) => ({ ...current, revision: (current.revision ?? 0) + 1, updatedAt: new Date().toISOString(), notifications: (current.notifications ?? []).map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })) })), []);

  const resetDemo = useCallback(() => setQueue((current) => ({ ...createJudgeDemoState(), revision: (current.revision ?? 0) + 1, updatedAt: new Date().toISOString() })), []);

  const toggleBrowserNotifications = useCallback(async () => {
    if (!('Notification' in window)) { notify('Browser notifications unavailable', 'Use the in-app notification centre for queue updates.', 'info'); return; }
    if (browserNotifications) { setBrowserNotifications(false); localStorage.setItem('queueless-browser-notifications', 'false'); return; }
    const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
    const enabled = permission === 'granted';
    setBrowserNotifications(enabled);
    localStorage.setItem('queueless-browser-notifications', String(enabled));
    notify(enabled ? 'Browser notifications enabled' : 'Browser notifications not enabled', enabled ? 'You’ll receive alerts for new queue events.' : 'Allow notifications in your browser settings to use this feature.', enabled ? 'success' : 'info');
  }, [browserNotifications, notify]);

  if (repository.mode === 'Supabase' && !authorized) return <div className="grid min-h-screen place-items-center bg-canvas p-4"><form onSubmit={submitSignIn} className="w-full max-w-[420px] rounded-3xl border border-slate-100 bg-white p-6 shadow-card sm:p-8"><Brand /><div className="mt-7 text-[10px] font-bold uppercase tracking-[.15em] text-brand-500">Supabase staff workspace</div><h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink">Sign in to manage queues</h1><p className="mt-2 text-xs leading-5 text-slate-500">Only authenticated users assigned in <code>queue_staff</code> can read or change the shared queue.</p><label htmlFor="staff-email" className="mt-5 block text-[11px] font-bold text-ink">Email</label><input id="staff-email" required type="email" autoComplete="username" value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand-300" /><label htmlFor="staff-password" className="mt-4 block text-[11px] font-bold text-ink">Password</label><input id="staff-password" required type="password" autoComplete="current-password" value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} className="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand-300" />{authError && <div role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-[11px] text-rose-700">{authError}</div>}{persistenceError && <div role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-[11px] text-amber-800">{persistenceError}</div>}<button disabled={authBusy} className="mt-5 w-full rounded-xl bg-brand-500 px-4 py-3 text-xs font-bold text-white hover:bg-brand-600 disabled:opacity-60">{authBusy ? 'Signing in…' : 'Sign in'}</button><p className="mt-4 text-[10px] leading-5 text-slate-400">Create the user in Supabase Authentication, then grant staff access using the migration instructions in README.md. This app does not expose service-role keys.</p></form></div>;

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
      <div className="mb-9 flex items-center justify-between"><button onClick={() => setView('home')} aria-label="QNova home"><Brand /></button><button className="rounded-lg p-2 text-slate-500 md:hidden" onClick={() => setMobileNavOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
      <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.17em] text-slate-400">Workspace</div>
      <nav className="space-y-1">
        {navigation.filter(({ id }) => canAccessView(role, id)).map(({ id, label, icon: Icon }) => <button key={id} onClick={() => openView(id)} className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold transition ${view === id ? 'bg-brand-50 text-brand-600' : 'text-slate-500 hover:bg-slate-50 hover:text-ink'}`}>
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
        <div className="min-w-0 flex-1"><div className="truncate text-xs font-bold">Maya Chen</div><div className="text-[11px] text-slate-400">{role[0].toUpperCase() + role.slice(1)} · {repository.mode === 'browser demo' ? 'Unsecured demo' : 'Assigned role'}</div></div>{repository.mode === 'browser demo' ? <select aria-label="Demo role" value={role} onChange={(event) => { const nextRole = event.target.value as QueueRole; localStorage.setItem('qnova-demo-role', nextRole); setRole(nextRole); if (!canAccessView(nextRole, view)) setView(nextRole === 'visitor' ? 'overview' : 'admin'); }} className="max-w-20 rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-[10px]"><option value="visitor">Visitor</option><option value="staff">Staff</option><option value="admin">Admin</option></select> : <ChevronDown size={15} className="text-slate-400" />}
      </div>
    </aside>

    <div className="min-h-screen md:pl-[254px]">
      <header className="sticky top-0 z-30 flex h-[70px] items-center justify-between border-b border-slate-100 bg-white/90 px-4 backdrop-blur-xl sm:px-7 lg:px-9">
        <div className="flex items-center gap-3"><button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden" aria-label="Open menu" onClick={() => setMobileNavOpen(true)}><Menu size={20} /></button><div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex"><span className="font-semibold text-slate-500">Workspace</span><span>/</span><span className="font-semibold text-ink">{navigation.find((item) => item.id === view)?.label}</span></div><button className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-slate-500 sm:hidden" onClick={() => setView('home')}><ArrowLeft size={15} /> QNova</button></div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700 sm:flex"><span className="h-1.5 w-1.5 animate-soft-pulse rounded-full bg-emerald-500" /> Live demo</div>
          <button onClick={() => setNoticeOpen((current) => !current)} aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`} className="relative rounded-xl p-2 text-slate-500 transition hover:bg-slate-50 hover:text-ink"><Bell size={18} />{unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-white bg-brand-500 px-1 text-[8px] font-bold text-white">{unreadCount}</span>}</button>
          <div className="hidden h-7 w-px bg-slate-100 sm:block" />
          <button onClick={() => notify('QNova quick guide', 'Choose a location, select a service counter, and reserve a digital token. Track your place in My tokens.', 'info')} className="hidden items-center gap-2 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-50 sm:flex"><CircleHelp size={16} /> Help</button>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e7eefe] text-[10px] font-bold text-brand-700">MC</div>
        </div>
        {noticeOpen && <div className="absolute right-5 top-[60px] z-50 w-[min(360px,calc(100vw-2rem))] rounded-2xl border border-slate-100 bg-white p-4 shadow-soft"><div className="flex items-center justify-between"><div><span className="text-sm font-bold">Notifications</span>{unreadCount > 0 && <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[9px] font-bold text-brand-600">{unreadCount} unread</span>}</div><div className="flex items-center gap-3"><button onClick={markNotificationsRead} className="text-[9px] font-bold text-brand-600">Mark all read</button><button onClick={() => setNoticeOpen(false)} aria-label="Close notifications" className="text-slate-400 hover:text-slate-700"><X size={15} /></button></div></div><button onClick={() => void toggleBrowserNotifications()} className="mt-3 flex w-full items-center justify-between rounded-xl bg-brand-50/70 p-3 text-left"><span><span className="block text-xs font-bold text-ink">Browser alerts</span><span className="mt-1 block text-[10px] text-slate-500">{browserNotifications ? 'Enabled for new queue events' : 'Optional; uses browser permission'}</span></span><span className={`rounded-full px-2 py-1 text-[9px] font-bold ${browserNotifications ? 'bg-emerald-100 text-emerald-700' : 'bg-white text-slate-500'}`}>{browserNotifications ? 'On' : 'Off'}</span></button><div className="mt-3 max-h-[300px] space-y-2 overflow-y-auto">{(queue.notifications ?? []).length ? (queue.notifications ?? []).map((item) => <div key={item.id} className={`rounded-xl p-3 ${item.readAt ? 'bg-slate-50' : 'bg-blue-50/70'}`}><div className="flex items-start gap-2"><span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${item.readAt ? 'bg-slate-300' : 'bg-brand-500'}`} /><span className="min-w-0 flex-1"><span className="block text-xs font-bold text-ink">{item.title}</span><span className="mt-1 block text-[10px] leading-4 text-slate-500">{item.detail}</span><span className="mt-1 block text-[9px] text-slate-400">{new Date(item.createdAt).toLocaleString()}</span></span></div></div>) : <p className="py-5 text-center text-xs text-slate-400">No notifications yet. New queue events will appear here.</p>}</div></div>}
      </header>

      <main className="mx-auto max-w-[1510px] px-4 pb-10 pt-7 sm:px-7 sm:pt-8 lg:px-9">
        {persistenceError && <div role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">Queue storage issue: {persistenceError} Changes may not be shared or saved.</div>}
        {view === 'overview' && <OverviewView queue={queue} clock={clock} onNavigate={openView} onBook={startBooking} />}
        {view === 'queues' && <QueueBrowser queue={queue} onBook={startBooking} />}
        {view === 'tokens' && <TokenTracker queue={queue} clock={clock} onCancel={doCancel} onFindQueues={() => openView('queues')} />}
        {view === 'analytics' && <AnalyticsView queue={queue} />}
        {view === 'demo' && canAccessView(role, 'demo') && <DemoMode queue={queue} onReset={resetDemo} onOpen={openView} />}
        {view === 'admin' && canAccessView(role, 'admin') && <AdminConsole queue={queue} onCallNext={doCallNext} onComplete={(id) => role !== 'visitor' && doComplete(id)} onCancel={doCancel} onSkip={(id) => role !== 'visitor' && setQueue((current) => skipToken(current, id))} onStart={(id) => role !== 'visitor' && setQueue((current) => startService(current, id))} onToggleCounter={(id) => role !== 'visitor' && setQueue((current) => toggleCounter(current, id))} onScan={() => setScannerOpen(true)} notify={notify} />}
      </main>
    </div>
    {bookingCounter !== undefined && <BookingModal queue={queue} defaultCounterId={bookingCounter} onClose={() => setBookingCounter(undefined)} onConfirm={confirmBooking} />}
    {scannerOpen && <QrScannerModal queue={queue} onClose={() => setScannerOpen(false)} onValidated={doScanResult} />}
    {toast && <Toast message={toast} onDismiss={() => setToast(null)} />}
  </div>;
}
