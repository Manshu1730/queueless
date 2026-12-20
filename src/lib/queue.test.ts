import { describe, expect, it } from 'vitest';
import { DEMO_STATE } from '../data/demo';
import { bookToken, callNext, cancelToken, completeToken, getEstimatedWait, getQueuePosition, getWaitingCount, skipToken, validateAndStartQrToken, validateQrToken } from './queue';
import type { QueueState } from '../types';
import { createJudgeDemoState } from './judgeDemo';

const fresh = (): QueueState => JSON.parse(JSON.stringify(DEMO_STATE)) as QueueState;

describe('QNova queue operations', () => {
  it('calculates a waiting visitor position and estimated wait from live queue state', () => {
    const state = fresh();
    expect(getQueuePosition(state, 'demo-h-139')).toBe(1);
    expect(getQueuePosition(state, 'demo-h-140')).toBe(2);
    expect(getEstimatedWait(state, 'ns-general', 'demo-h-140')).toBe(12);
  });

  it('books a sequential token and updates the live queue', () => {
    const state = bookToken(fresh(), { counterId: 'ns-general', customerName: 'Demo visitor' });
    const token = state.tokens.at(-1);
    expect(token?.number).toBe('H-142');
    expect(token?.customerName).toBe('Demo visitor');
    expect(getWaitingCount(state, 'ns-general')).toBe(4);
    expect(state.counters.find((counter) => counter.id === 'ns-general')?.nextNumber).toBe(143);
    expect(bookToken(state, { counterId: 'ns-general', customerName: ' demo visitor ' })).toBe(state);
  });

  it('calls waiting tokens in FIFO order and completes only a called token', () => {
    const base = fresh();
    const blocked = callNext(base, 'ns-general');
    expect(blocked).toBe(base);
    const state = callNext(completeToken(base, 'demo-h-138'), 'ns-general');
    expect(state.tokens.find((token) => token.id === 'demo-h-139')?.status).toBe('called');
    const completed = completeToken(state, 'demo-h-139');
    expect(completed.tokens.find((token) => token.id === 'demo-h-139')?.status).toBe('completed');
    expect(completed.counters.find((counter) => counter.id === 'ns-general')?.servedToday).toBe(66);
    expect(completeToken(fresh(), 'demo-h-139').tokens.find((token) => token.id === 'demo-h-139')?.status).toBe('waiting');
  });

  it('cancels an active token but does not rewrite terminal states', () => {
    const state = cancelToken(fresh(), 'demo-h-140');
    expect(state.tokens.find((token) => token.id === 'demo-h-140')?.status).toBe('cancelled');
    expect(cancelToken(state, 'demo-h-140')).toBe(state);
  });

  it('skips a queued visitor and removes them from active counts', () => {
    const state = fresh();
    const skipped = skipToken(state, 'demo-h-140');
    expect(skipped.tokens.find((token) => token.id === 'demo-h-140')?.status).toBe('skipped');
    expect(getWaitingCount(skipped, 'ns-general')).toBe(2);
    expect(skipToken(skipped, 'demo-h-140')).toBe(skipped);
  });

  it('requires a QR proof, rejects expired/reused passes, and starts only called tokens', () => {
    const base = fresh();
    const booking = bookToken(base, { counterId: 'ns-general', customerName: 'QR test' });
    const token = booking.tokens.at(-1)!;
    const value = `queueless://token/${token.id}?proof=${token.qrNonce}`;
    expect(validateQrToken(booking, token.id).valid).toBe(false);
    expect(validateQrToken(booking, value).valid).toBe(true);
    expect(validateAndStartQrToken(booking, value).valid).toBe(false); // Must be called first.
    const ready = { ...booking, tokens: booking.tokens.map((entry) => entry.id === token.id ? { ...entry, status: 'called' as const } : entry) };
    const checkedIn = validateAndStartQrToken(ready, value);
    expect(checkedIn.valid).toBe(true);
    expect(checkedIn.token?.status).toBe('serving');
    expect(validateQrToken(checkedIn.state, value).valid).toBe(false);
    const expired = { ...booking, tokens: booking.tokens.map((entry) => entry.id === token.id ? { ...entry, expiresAt: new Date(Date.now() - 1).toISOString() } : entry) };
    expect(validateQrToken(expired, value).message).toMatch(/expired/i);
  });

  it('resets the AIIMS Gorakhpur judge demo to H-141 at position five with four visitors ahead', () => {
    const judge = createJudgeDemoState();
    const token = judge.tokens.find((entry) => entry.number === 'H-141');
    expect(token).toBeDefined();
    expect(token?.status).toBe('waiting');
    expect(token?.qrNonce).toBeTruthy();
    expect(getQueuePosition(judge, token!.id)).toBe(5);
    expect(getEstimatedWait(judge, 'ns-general', token!.id)).toBe(20);
  });

  it('uses labeled Gorakhpur demo institutions and supports visitor booking at DDU', () => {
    const state = fresh();
    expect(state.locations.map((location) => location.name)).toEqual(expect.arrayContaining([
      expect.stringContaining('AIIMS Gorakhpur'),
      expect.stringContaining('Deen Dayal Upadhyaya Gorakhpur University'),
      expect.stringContaining('Demo'),
    ]));
    const next = bookToken(state, { counterId: 'eu-admissions', customerName: 'Demo visitor' });
    expect(next.tokens.at(-1)?.number).toMatch(/^U-/);
    expect(next.counters.find((counter) => counter.id === 'eu-admissions')?.nextNumber).toBe(74);
  });

});
