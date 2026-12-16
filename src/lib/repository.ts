import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEMO_STATE } from '../data/demo';
import type { QueueState } from '../types';

const STORAGE_KEY = 'queueless-demo-state-v1';
const REMOTE_ROW_ID = 'queueless-demo';

export interface QueueRepository {
  load(): Promise<QueueState>;
  save(state: QueueState): Promise<void>;
  subscribe(onChange: () => void): () => void;
  readonly mode: 'browser demo' | 'Supabase';
}

function cloneSeed(): QueueState {
  return JSON.parse(JSON.stringify(DEMO_STATE)) as QueueState;
}

export class LocalQueueRepository implements QueueRepository {
  readonly mode = 'browser demo' as const;

  async load(): Promise<QueueState> {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) as QueueState : cloneSeed();
    } catch {
      return cloneSeed();
    }
  }

  async save(state: QueueState): Promise<void> {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { console.warn('Could not persist QueueLess demo state.', error); }
  }

  subscribe(): () => void {
    const onStorage = (event: StorageEvent) => { if (event.key === STORAGE_KEY) window.dispatchEvent(new Event('queueless:remote-change')); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }
}

class SupabaseQueueRepository implements QueueRepository {
  readonly mode = 'Supabase' as const;
  private readonly local = new LocalQueueRepository();

  constructor(private readonly client: SupabaseClient) {}

  async load(): Promise<QueueState> {
    try {
      const { data, error } = await this.client.from('queue_state').select('payload').eq('id', REMOTE_ROW_ID).maybeSingle();
      if (error) throw error;
      if (data?.payload) return data.payload as QueueState;
      return cloneSeed();
    } catch (error) {
      console.warn('Supabase queue read unavailable; using local demo data.', error);
      return this.local.load();
    }
  }

  async save(state: QueueState): Promise<void> {
    try {
      const { error } = await this.client.from('queue_state').upsert({ id: REMOTE_ROW_ID, payload: state, updated_at: new Date().toISOString() });
      if (error) throw error;
    } catch (error) {
      console.warn('Supabase queue write unavailable; retaining local demo state.', error);
      await this.local.save(state);
    }
  }

  subscribe(onChange: () => void): () => void {
    const channel = this.client.channel('queueless-state')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'queue_state', filter: `id=eq.${REMOTE_ROW_ID}` }, onChange)
      .subscribe();
    return () => { void this.client.removeChannel(channel); };
  }
}

export function createQueueRepository(): QueueRepository {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (url && anonKey) return new SupabaseQueueRepository(createClient(url, anonKey));
  return new LocalQueueRepository();
}

export const DEMO_STORAGE_KEY = STORAGE_KEY;
