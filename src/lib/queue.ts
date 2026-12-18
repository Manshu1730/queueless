import type { BookTokenInput, QueueState, QueueToken, ServiceCounter, TokenStatus } from '../types';

const activeStatuses: TokenStatus[] = ['waiting', 'approaching', 'called', 'serving'];
export const isActiveToken = (status: TokenStatus) => activeStatuses.includes(status);

export function getCounterTokens(state: QueueState, counterId: string): QueueToken[] {
  return state.tokens.filter((token) => token.counterId === counterId && isActiveToken(token.status)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function getWaitingCount(state: QueueState, counterId: string): number {
  return state.tokens.filter((token) => token.counterId === counterId && (token.status === 'waiting' || token.status === 'approaching')).length;
}

export function getNowServing(state: QueueState, counterId: string): QueueToken | undefined {
  return state.tokens.find((token) => token.counterId === counterId && (token.status === 'called' || token.status === 'serving'));
}

export function getQueuePosition(state: QueueState, tokenId: string): number | null {
  const token = state.tokens.find((entry) => entry.id === tokenId);
  if (!token || !['waiting', 'approaching'].includes(token.status)) return null;
  const ordered = getCounterTokens(state, token.counterId).filter((entry) => entry.status === 'waiting' || entry.status === 'approaching');
  return ordered.findIndex((entry) => entry.id === tokenId) + 1 || null;
}

export function getEffectiveServiceMinutes(state: QueueState, counterId: string): number {
  const counter = state.counters.find((entry) => entry.id === counterId);
  if (!counter) return 0;
  const observed = state.tokens.filter((token) => token.counterId === counterId && token.status === 'completed' && token.serviceStartedAt && token.completedAt)
    .map((token) => Math.max(1, (new Date(token.completedAt!).getTime() - new Date(token.serviceStartedAt!).getTime()) / 60_000))
    .filter(Number.isFinite)
    .slice(-12);
  const sample = observed.length ? observed : counter.serviceDurationsMins ?? [];
  if (!sample.length) return counter.avgServiceMins;
  const mean = sample.reduce((sum, item) => sum + item, 0) / sample.length;
  return Math.max(1, Math.round((counter.avgServiceMins * 0.35 + mean * 0.65) * 10) / 10);
}

export function getEstimatedWait(state: QueueState, counterId: string, tokenId?: string): number {
  const counter = state.counters.find((entry) => entry.id === counterId);
  if (!counter) return 0;
  const waiting = getCounterTokens(state, counterId).filter((entry) => entry.status === 'waiting' || entry.status === 'approaching');
  const targetIndex = tokenId ? waiting.findIndex((entry) => entry.id === tokenId) : -1;
  const peopleAhead = targetIndex >= 0 ? targetIndex + 1 : waiting.length;
  const inService = getNowServing(state, counterId);
  const serviceMins = getEffectiveServiceMinutes(state, counterId);
  const remainingService = inService?.serviceStartedAt
    ? Math.max(0, serviceMins - (Date.now() - new Date(inService.serviceStartedAt).getTime()) / 60_000)
    : inService ? serviceMins * 0.65 : 0;
  return Math.max(0, Math.round(remainingService + Math.max(0, peopleAhead - 1) * serviceMins));
}

function createActivity(state: QueueState, label: string, detail: string, kind: QueueState['activity'][number]['kind']) {
  const now = new Date().toISOString();
  return [{ id: `activity-${crypto.randomUUID()}`, label, detail, time: 'Just now', kind, createdAt: now }, ...state.activity].slice(0, 30);
}

function addNotification(state: QueueState, token: QueueToken | undefined, kind: NonNullable<QueueState['notifications']>[number]['kind'], title: string, detail: string) {
  const notifications = state.notifications ?? [];
  const duplicate = notifications.some((item) => item.tokenId === token?.id && item.kind === kind);
  if (duplicate) return notifications;
  return [{ id: crypto.randomUUID(), tokenId: token?.id, kind, title, detail, createdAt: new Date().toISOString() }, ...notifications].slice(0, 60);
}

function baseUpdate(state: QueueState): QueueState {
  return { ...state, revision: (state.revision ?? 0) + 1, updatedAt: new Date().toISOString() };
}

export function bookToken(state: QueueState, input: BookTokenInput): QueueState {
  const counter = state.counters.find((entry) => entry.id === input.counterId);
  if (!counter || counter.status === 'paused') return state;
  const customerName = input.customerName.trim() || 'QueueLess visitor';
  const duplicateActive = state.tokens.some((entry) => entry.origin === 'visitor' && entry.counterId === counter.id && entry.customerName.trim().toLocaleLowerCase() === customerName.toLocaleLowerCase() && isActiveToken(entry.status));
  if (duplicateActive) return state;
  const number = `${counter.prefix}-${String(counter.nextNumber).padStart(3, '0')}`;
  const createdAt = new Date().toISOString();
  const token: QueueToken = { id: crypto.randomUUID(), qrNonce: crypto.randomUUID(), expiresAt: new Date(Date.now() + 24 * 60 * 60_000).toISOString(), counterId: counter.id, number, customerName, createdAt, status: 'waiting', origin: 'visitor', priority: 'standard' };
  const location = state.locations.find((entry) => entry.id === counter.locationId);
  const updated = baseUpdate({ ...state, counters: state.counters.map((entry) => entry.id === counter.id ? { ...counter, nextNumber: counter.nextNumber + 1 } : entry), tokens: [...state.tokens, token], activity: createActivity(state, `Token ${number} booked`, `${counter.service} · ${location?.shortName ?? 'Service location'}`, 'booked') });
  return { ...updated, notifications: addNotification(state, token, 'booked', `${number} is reserved`, `${location?.shortName ?? 'Your service'} · ${counter.service}`) };
}

function changeStatus(state: QueueState, tokenId: string, status: TokenStatus, kind: QueueState['activity'][number]['kind'], notificationKind?: NonNullable<QueueState['notifications']>[number]['kind']): QueueState {
  const token = state.tokens.find((entry) => entry.id === tokenId);
  if (!token) return state;
  const allowed: Record<TokenStatus, TokenStatus[]> = {
    waiting: ['approaching', 'called', 'skipped', 'cancelled'], approaching: ['waiting', 'called', 'skipped', 'cancelled'],
    called: ['serving', 'completed', 'skipped', 'cancelled'], serving: ['completed', 'skipped', 'cancelled'],
    completed: [], skipped: [], cancelled: [],
  };
  if (!allowed[token.status].includes(status)) return state;
  const now = new Date().toISOString();
  const nextToken: QueueToken = { ...token, status,
    ...(status === 'called' ? { calledAt: now } : {}),
    ...(status === 'serving' ? { serviceStartedAt: now } : {}),
    ...(status === 'completed' ? { completedAt: now, ...(token.serviceStartedAt ? {} : { serviceStartedAt: token.calledAt ?? now }) } : {}),
  };
  const counter = state.counters.find((entry) => entry.id === token.counterId);
  const location = state.locations.find((entry) => entry.id === counter?.locationId);
  const label = status === 'called' ? 'called' : status === 'serving' ? 'started service' : status === 'completed' ? 'completed' : status === 'skipped' ? 'skipped' : status === 'approaching' ? 'approaching' : 'cancelled';
  const detail = `${counter?.service ?? 'Service'} · ${location?.shortName ?? 'Service location'}`;
  const updated = baseUpdate({ ...state,
    tokens: state.tokens.map((entry) => entry.id === tokenId ? nextToken : entry),
    counters: status === 'completed' ? state.counters.map((entry) => entry.id === token.counterId ? { ...entry, servedToday: entry.servedToday + 1 } : entry) : state.counters,
    activity: createActivity(state, `Token ${token.number} ${label}`, detail, kind),
  });
  return notificationKind ? { ...updated, notifications: addNotification(state, nextToken, notificationKind, `Token ${token.number} ${label}`, detail) } : updated;
}

export function callNext(state: QueueState, counterId: string): QueueState {
  const counter = state.counters.find((entry) => entry.id === counterId);
  if (!counter || counter.status === 'paused' || getNowServing(state, counterId)) return state;
  const next = getCounterTokens(state, counterId).find((token) => token.status === 'waiting' || token.status === 'approaching');
  return next ? changeStatus(state, next.id, 'called', 'called', 'called') : state;
}

export function startService(state: QueueState, tokenId: string): QueueState {
  const token = state.tokens.find((entry) => entry.id === tokenId);
  if (!token || token.status !== 'called') return state;
  return changeStatus(state, tokenId, 'serving', 'serving');
}

export function completeToken(state: QueueState, tokenId: string): QueueState {
  const token = state.tokens.find((entry) => entry.id === tokenId);
  if (!token || (token.status !== 'called' && token.status !== 'serving')) return state;
  return changeStatus(state, tokenId, 'completed', 'completed', 'completed');
}

export function skipToken(state: QueueState, tokenId: string): QueueState {
  const token = state.tokens.find((entry) => entry.id === tokenId);
  if (!token || (token.status !== 'waiting' && token.status !== 'approaching' && token.status !== 'called' && token.status !== 'serving')) return state;
  return changeStatus(state, tokenId, 'skipped', 'skipped', 'skipped');
}

export function cancelToken(state: QueueState, tokenId: string): QueueState {
  const token = state.tokens.find((entry) => entry.id === tokenId);
  if (!token || (token.status !== 'waiting' && token.status !== 'approaching' && token.status !== 'called')) return state;
  return changeStatus(state, tokenId, 'cancelled', 'cancelled');
}

export function markApproaching(state: QueueState, tokenId: string): QueueState {
  const token = state.tokens.find((entry) => entry.id === tokenId);
  if (!token || token.status !== 'waiting') return state;
  return changeStatus(state, tokenId, 'approaching', 'approaching', 'approaching');
}

export function validateQrToken(state: QueueState, scannedValue: string): { valid: boolean; message: string; token?: QueueToken } {
  const match = scannedValue.trim().match(/^(?:queueless:\/\/token\/)?([a-f\d-]{36})(?:\?proof=([a-f\d-]{36}))?$/i);
  if (!match) return { valid: false, message: 'This is not a valid QueueLess token QR.' };
  const token = state.tokens.find((entry) => entry.id === match[1]);
  if (!token) return { valid: false, message: 'Token not found. It may be expired or belong to another queue.' };
  if (!token.qrNonce) return { valid: false, message: 'This token does not have a verifiable QR pass.' };
  if (token.expiresAt && Date.parse(token.expiresAt) <= Date.now()) return { valid: false, message: 'This QR pass has expired. Please book a new token.' };
  if (!match[2] || match[2] !== token.qrNonce) return { valid: false, message: 'QR proof is missing or invalid.' };
  if (!['waiting', 'approaching', 'called'].includes(token.status)) return { valid: false, message: `This token has already been ${token.status}.` };
  if (token.qrValidatedAt) return { valid: false, message: 'This QR has already been scanned. Duplicate validation is blocked.', token };
  return { valid: true, message: `Verified ${token.number} · ${token.customerName}`, token };
}

export function validateAndStartQrToken(state: QueueState, scannedValue: string): { state: QueueState; valid: boolean; message: string; token?: QueueToken } {
  const result = validateQrToken(state, scannedValue);
  if (!result.valid || !result.token) return { state, ...result };
  if (result.token.status !== 'called') return { state, valid: false, message: 'Call this token from the Admin Console before checking in.' , token: result.token };
  const servingState = changeStatus(state, result.token.id, 'serving', 'serving');
  const current = servingState.tokens.find((item) => item.id === result.token!.id)!;
  const now = new Date().toISOString();
  const next = baseUpdate({ ...servingState, tokens: servingState.tokens.map((item) => item.id === current.id ? { ...item, qrValidatedAt: now, status: 'serving' as const, serviceStartedAt: now } : item) });
  return { state: next, valid: true, message: `${result.token.number} checked in at the counter.`, token: next.tokens.find((item) => item.id === current.id) };
}

export function toggleCounter(state: QueueState, counterId: string): QueueState {
  const counter = state.counters.find((entry) => entry.id === counterId);
  if (!counter) return state;
  const status = counter.status === 'open' ? 'paused' : 'open';
  const updated = baseUpdate({ ...state, counters: state.counters.map((entry) => entry.id === counterId ? { ...entry, status } : entry) });
  const location = state.locations.find((entry) => entry.id === counter.locationId);
  return { ...updated, activity: createActivity(state, `${counter.label} ${status === 'paused' ? 'paused' : 'reopened'}`, `${counter.service} · ${location?.shortName ?? 'Service location'}`, 'counter'), notifications: addNotification(state, undefined, 'counter', `${counter.label} ${status}`, `${counter.service} · ${location?.shortName ?? 'Service location'}`) };
}

export function setDemoStage(state: QueueState, stage: NonNullable<QueueState['demoStage']>): QueueState {
  return baseUpdate({ ...state, demoMode: true, demoStage: stage });
}

export function resetJudgeDemo(state: QueueState): QueueState {
  const nsCounter = state.counters.find((counter) => counter.id === 'ns-general');
  if (!nsCounter) return state;
  const otherTokens = state.tokens.filter((token) => token.counterId !== nsCounter.id);
  const now = Date.now();
  const ahead = [137, 138, 139, 140].map((num, index): QueueToken => ({ id: `judge-ahead-${num}`, counterId: nsCounter.id, number: `H-${num}`, customerName: ['Aarav Mehta', 'Maya Chen', 'Kabir Shah', 'Ishaan Rao'][index], createdAt: new Date(now - (4 - index) * 60_000).toISOString(), status: 'waiting', origin: 'demo', priority: 'standard' }));
  const tokens = [...otherTokens, ...ahead];
  return { ...state, counters: state.counters.map((counter) => counter.id === nsCounter.id ? { ...counter, nextNumber: 141, servedToday: 64, avgServiceMins: 5, serviceDurationsMins: [5], status: 'open' } : counter), tokens, activity: [], notifications: [], demoMode: true, demoStage: 'ready', revision: (state.revision ?? 0) + 1, updatedAt: new Date().toISOString() };
}

export function simulateDemoStep(state: QueueState): QueueState {
  const inService = state.tokens.find((token) => token.status === 'called' && token.origin === 'demo');
  if (inService) return completeToken(state, inService.id);
  const activeCounter = state.counters.find((counter) => counter.status === 'open' && state.tokens.some((token) => token.counterId === counter.id && (token.status === 'waiting' || token.status === 'approaching') && token.origin === 'demo'));
  if (!activeCounter) return state;
  const next = getCounterTokens(state, activeCounter.id).find((token) => (token.status === 'waiting' || token.status === 'approaching') && token.origin === 'demo');
  return next ? callNext(state, activeCounter.id) : state;
}

export function getCounterSummary(state: QueueState, counter: ServiceCounter) {
  const waiting = getWaitingCount(state, counter.id);
  const called = getNowServing(state, counter.id);
  return { waiting, called, waitMinutes: getEstimatedWait(state, counter.id), status: counter.status, avgServiceMins: getEffectiveServiceMinutes(state, counter.id) };
}

export function calculateQueueAnalytics(state: QueueState) {
  const activeTokens = state.tokens.filter((token) => isActiveToken(token.status));
  const completed = state.tokens.filter((token) => token.status === 'completed');
  const serviceMinutes = completed.flatMap((token) => token.serviceStartedAt && token.completedAt ? [(new Date(token.completedAt).getTime() - new Date(token.serviceStartedAt).getTime()) / 60_000] : []).filter(Number.isFinite);
  const averageServiceMins = serviceMinutes.length ? serviceMinutes.reduce((sum, item) => sum + item, 0) / serviceMinutes.length : state.counters.reduce((sum, counter) => sum + getEffectiveServiceMinutes(state, counter.id), 0) / Math.max(1, state.counters.length);
  const activeCounters = state.counters.filter((counter) => counter.status === 'open');
  const utilizedCounters = activeCounters.filter((counter) => getNowServing(state, counter.id) !== undefined).length;
  const elapsedMins = activeCounters.length * Math.max(0, Math.min(480, (Date.now() - new Date(new Date().setHours(9, 0, 0, 0)).getTime()) / 60_000));
  const busyMins = state.tokens.reduce((sum, token) => {
    if (!token.serviceStartedAt) return sum;
    const end = token.completedAt ? new Date(token.completedAt).getTime() : Date.now();
    return sum + Math.max(0, Math.min(480, (end - new Date(token.serviceStartedAt).getTime()) / 60_000));
  }, 0);
  const visitorCounts = new Map<number, number>();
  for (const token of state.tokens) { const hour = new Date(token.createdAt).getHours(); visitorCounts.set(hour, (visitorCounts.get(hour) ?? 0) + 1); }
  const peakHour = [...visitorCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const activeWaits = activeTokens.map((token) => getEstimatedWait(state, token.counterId, token.id));
  return { totalVisitors: state.tokens.length, activeTokens: activeTokens.length, completedServices: completed.length, averageWaitingMins: activeWaits.length ? Math.round(activeWaits.reduce((a, b) => a + b, 0) / activeWaits.length) : 0, averageServiceMins: Math.round(averageServiceMins * 10) / 10, counterUtilization: elapsedMins ? Math.min(100, Math.round((busyMins + utilizedCounters * 0) / elapsedMins * 100)) : 0, peakHour };
}
