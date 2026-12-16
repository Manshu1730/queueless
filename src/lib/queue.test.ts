import { describe, expect, it } from 'vitest';
import { DEMO_STATE } from '../data/demo';
import { bookToken, callNext, cancelToken, completeToken, getEstimatedWait, getQueuePosition, getWaitingCount } from './queue';
import type { QueueState } from '../types';

const fresh = (): QueueState => JSON.parse(JSON.stringify(DEMO_STATE)) as QueueState;

describe('QueueLess queue operations', () => {
  it('calculates a waiting visitor position and estimated wait from live queue state', () => {
    const state = fresh();
    expect(getQueuePosition(state, 'demo-h-139')).toBe(1);
    expect(getQueuePosition(state, 'demo-h-140')).toBe(2);
    expect(getEstimatedWait(state, 'ns-general', 'demo-h-140')).toBe(19);
  });

  it('books a sequential token and updates the live queue', () => {
    const state = bookToken(fresh(), { counterId: 'ns-general', customerName: 'Demo visitor' });
    const token = state.tokens.at(-1);
    expect(token?.number).toBe('H-142');
    expect(token?.customerName).toBe('Demo visitor');
    expect(getWaitingCount(state, 'ns-general')).toBe(4);
    expect(state.counters.find((counter) => counter.id === 'ns-general')?.nextNumber).toBe(143);
  });

  it('calls waiting tokens in FIFO order and completes only a called token', () => {
    const state = callNext(fresh(), 'ns-general');
    expect(state.tokens.find((token) => token.id === 'demo-h-139')?.status).toBe('called');
    const completed = completeToken(state, 'demo-h-139');
    expect(completed.tokens.find((token) => token.id === 'demo-h-139')?.status).toBe('completed');
    expect(completed.counters.find((counter) => counter.id === 'ns-general')?.servedToday).toBe(65);
    expect(completeToken(fresh(), 'demo-h-139').tokens.find((token) => token.id === 'demo-h-139')?.status).toBe('waiting');
  });

  it('cancels an active token but does not rewrite terminal states', () => {
    const state = cancelToken(fresh(), 'demo-h-140');
    expect(state.tokens.find((token) => token.id === 'demo-h-140')?.status).toBe('cancelled');
    expect(cancelToken(state, 'demo-h-140')).toBe(state);
  });
});
