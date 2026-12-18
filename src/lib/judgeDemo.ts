import { DEMO_STATE } from '../data/demo';
import { bookToken, resetJudgeDemo } from './queue';
import type { QueueState } from '../types';

export function createJudgeDemoState(): QueueState {
  const demo = resetJudgeDemo(JSON.parse(JSON.stringify(DEMO_STATE)) as QueueState);
  const booked = bookToken(demo, { counterId: 'ns-general', customerName: 'Himanshu Nishad' });
  return { ...booked, demoMode: true, demoStage: 'booked', revision: 1 };
}

export const JUDGE_TOKEN_NUMBER = 'H-141';
export const JUDGE_COUNTER_ID = 'ns-general';
