import type { BookTokenInput, QueueState, QueueToken, ServiceCounter, TokenStatus } from '../types';

export const isActiveToken = (status: TokenStatus) => status === 'waiting' || status === 'called';

export function getCounterTokens(state: QueueState, counterId: string): QueueToken[] {
  return state.tokens
    .filter((token) => token.counterId === counterId && isActiveToken(token.status))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function getWaitingCount(state: QueueState, counterId: string): number {
  return state.tokens.filter((token) => token.counterId === counterId && token.status === 'waiting').length;
}

export function getNowServing(state: QueueState, counterId: string): QueueToken | undefined {
  return state.tokens.find((token) => token.counterId === counterId && token.status === 'called');
}

export function getQueuePosition(state: QueueState, tokenId: string): number | null {
  const token = state.tokens.find((entry) => entry.id === tokenId);
  if (!token || token.status !== 'waiting') return null;
  return getCounterTokens(state, token.counterId).filter((entry) => entry.status === 'waiting' && entry.createdAt.localeCompare(token.createdAt) <= 0).length;
}

export function getEstimatedWait(state: QueueState, counterId: string, tokenId?: string): number {
  const counter = state.counters.find((entry) => entry.id === counterId);
  if (!counter) return 0;
  const waiting = getCounterTokens(state, counterId).filter((entry) => entry.status === 'waiting');
  const index = tokenId ? waiting.findIndex((entry) => entry.id === tokenId) : -1;
  const peopleAhead = index >= 0 ? index + 1 : waiting.length;
  const currentlyServing = getNowServing(state, counterId) ? 1 : 0;
  return Math.max(0, Math.round((peopleAhead + currentlyServing * 0.65) * counter.avgServiceMins));
}

const activity = (state: QueueState, label: string, detail: string, kind: QueueState['activity'][number]['kind']): QueueState['activity'] => [
  { id: `activity-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, label, detail, time: 'Just now', kind },
  ...state.activity,
].slice(0, 8);

export function bookToken(state: QueueState, input: BookTokenInput): QueueState {
  const counter = state.counters.find((entry) => entry.id === input.counterId);
  if (!counter || counter.status === 'paused') return state;
  const number = `${counter.prefix}-${String(counter.nextNumber).padStart(3, '0')}`;
  const token: QueueToken = {
    id: `visitor-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    counterId: counter.id,
    number,
    customerName: input.customerName.trim() || 'QueueLess visitor',
    createdAt: new Date().toISOString(),
    status: 'waiting',
    origin: 'visitor',
    priority: 'standard',
  };
  const location = state.locations.find((entry) => entry.id === counter.locationId);
  const nextCounter = { ...counter, nextNumber: counter.nextNumber + 1 };
  return {
    ...state,
    counters: state.counters.map((entry) => entry.id === counter.id ? nextCounter : entry),
    tokens: [...state.tokens, token],
    activity: activity(state, `Token ${number} booked`, `${counter.service} · ${location?.shortName ?? 'Service location'}`, 'booked'),
    updatedAt: new Date().toISOString(),
  };
}

export function callNext(state: QueueState, counterId: string): QueueState {
  const counter = state.counters.find((entry) => entry.id === counterId);
  if (!counter || counter.status === 'paused') return state;
  const next = getCounterTokens(state, counterId).find((token) => token.status === 'waiting');
  if (!next) return state;
  const location = state.locations.find((entry) => entry.id === counter.locationId);
  return {
    ...state,
    tokens: state.tokens.map((token) => token.id === next.id ? { ...token, status: 'called' } : token),
    activity: activity(state, `Token ${next.number} called`, `${counter.service} · ${location?.shortName ?? 'Service location'}`, 'called'),
    updatedAt: new Date().toISOString(),
  };
}

export function completeToken(state: QueueState, tokenId: string): QueueState {
  const token = state.tokens.find((entry) => entry.id === tokenId);
  if (!token || token.status !== 'called') return state;
  const counter = state.counters.find((entry) => entry.id === token.counterId);
  const location = state.locations.find((entry) => entry.id === counter?.locationId);
  return {
    ...state,
    tokens: state.tokens.map((entry) => entry.id === tokenId ? { ...entry, status: 'completed' } : entry),
    counters: state.counters.map((entry) => entry.id === token.counterId ? { ...entry, servedToday: entry.servedToday + 1 } : entry),
    activity: activity(state, `Token ${token.number} completed`, `${counter?.service ?? 'Service'} · ${location?.shortName ?? 'Service location'}`, 'completed'),
    updatedAt: new Date().toISOString(),
  };
}

export function cancelToken(state: QueueState, tokenId: string): QueueState {
  const token = state.tokens.find((entry) => entry.id === tokenId);
  if (!token || !isActiveToken(token.status)) return state;
  const counter = state.counters.find((entry) => entry.id === token.counterId);
  const location = state.locations.find((entry) => entry.id === counter?.locationId);
  return {
    ...state,
    tokens: state.tokens.map((entry) => entry.id === tokenId ? { ...entry, status: 'cancelled' } : entry),
    activity: activity(state, `Token ${token.number} cancelled`, `${counter?.service ?? 'Service'} · ${location?.shortName ?? 'Service location'}`, 'cancelled'),
    updatedAt: new Date().toISOString(),
  };
}

export function toggleCounter(state: QueueState, counterId: string): QueueState {
  const counter = state.counters.find((entry) => entry.id === counterId);
  if (!counter) return state;
  return {
    ...state,
    counters: state.counters.map((entry) => entry.id === counterId ? { ...entry, status: entry.status === 'open' ? 'paused' : 'open' } : entry),
    updatedAt: new Date().toISOString(),
  };
}

export function simulateDemoStep(state: QueueState): QueueState {
  const inService = state.tokens.find((token) => token.status === 'called' && token.origin === 'demo');
  if (inService) return completeToken(state, inService.id);
  const activeCounter = state.counters.find((counter) => counter.status === 'open' && state.tokens.some((token) => token.counterId === counter.id && token.status === 'waiting' && token.origin === 'demo'));
  if (activeCounter) {
    const next = getCounterTokens(state, activeCounter.id).find((token) => token.status === 'waiting' && token.origin === 'demo');
    return next ? callNext(state, activeCounter.id) : state;
  }
  return state;
}

export function getCounterSummary(state: QueueState, counter: ServiceCounter) {
  const waiting = getWaitingCount(state, counter.id);
  const called = getNowServing(state, counter.id);
  return { waiting, called, waitMinutes: getEstimatedWait(state, counter.id), status: counter.status };
}
