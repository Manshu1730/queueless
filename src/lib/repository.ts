import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEMO_STATE } from '../data/demo';
import { validateAndStartQrToken } from './queue';
import type { QueueState } from '../types';
import type { QueueRole } from './permissions';

const STORAGE_KEY = 'queueless-demo-state-v2';
const REMOTE_ROW_ID = 'queueless-demo';
export interface QueueRepository {
  load(): Promise<QueueState>;
  save(state: QueueState): Promise<void>;
  validateQr(state: QueueState, scannedValue: string): Promise<{ state: QueueState; valid: boolean; message: string }>;
  hasStaffAccess(): Promise<boolean>;
  getRole(): Promise<QueueRole | null>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  subscribeAuth(onChange: () => void): () => void;
  subscribe(onChange: () => void): () => void;
  readonly mode: 'browser demo' | 'Supabase';
}
function cloneSeed(): QueueState { return JSON.parse(JSON.stringify(DEMO_STATE)) as QueueState; }

export class LocalQueueRepository implements QueueRepository {
  readonly mode = 'browser demo' as const;
  async load(): Promise<QueueState> {
    try { const saved = localStorage.getItem(STORAGE_KEY); return saved ? JSON.parse(saved) as QueueState : cloneSeed(); } catch { return cloneSeed(); }
  }
  async save(state: QueueState): Promise<void> {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { console.warn('Could not persist QNova demo state.', error); }
  }
  async validateQr(state: QueueState, scannedValue: string) {
    const result = validateAndStartQrToken(state, scannedValue);
    return { state: result.state, valid: result.valid, message: result.message };
  }
  async hasStaffAccess() { return true; }
  async getRole(): Promise<QueueRole> { return (localStorage.getItem('qnova-demo-role') as QueueRole | null) ?? 'visitor'; }
  async signIn(): Promise<void> { throw new Error('Sign-in is not used in browser demo mode.'); }
  async signOut(): Promise<void> { return; }
  subscribeAuth(): () => void { return () => undefined; }
  subscribe(onChange: () => void): () => void {
    const onStorage = (event: StorageEvent) => { if (event.key === STORAGE_KEY) onChange(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }
}

class SupabaseQueueRepository implements QueueRepository {
  readonly mode = 'Supabase' as const;
  private currentRevision: number | undefined;
  constructor(private readonly client: SupabaseClient) {}
  async getRole(): Promise<QueueRole | null> {
    const { data: { user }, error } = await this.client.auth.getUser();
    if (error || !user) return null;
    const { data, error: roleError } = await this.client.from('queue_staff').select('role').eq('user_id', user.id).maybeSingle();
    if (roleError || !data) return null;
    return data.role === 'admin' ? 'admin' : data.role === 'staff' || data.role === 'operator' ? 'staff' : null;
  }
  async hasStaffAccess(): Promise<boolean> { const role = await this.getRole(); return role === 'staff' || role === 'admin'; }
  async signIn(email: string, password: string): Promise<void> {
    const { error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
    if (!(await this.hasStaffAccess())) { await this.client.auth.signOut(); throw new Error('This account is not assigned a QNova staff role.'); }
  }
  async signOut(): Promise<void> { const { error } = await this.client.auth.signOut(); if (error) throw new Error(error.message); }
  subscribeAuth(onChange: () => void): () => void {
    const { data: { subscription } } = this.client.auth.onAuthStateChange(() => onChange());
    return () => subscription.unsubscribe();
  }
  async load(): Promise<QueueState> {
    const { data, error } = await this.client.from('queue_state').select('payload,revision').eq('id', REMOTE_ROW_ID).maybeSingle();
    if (error) throw new Error('Could not load the shared queue. Check Supabase authentication, schema and staff role.');
    if (data?.payload) { this.currentRevision = Number(data.revision ?? data.payload.revision ?? 0); return data.payload as QueueState; }
    const { error: seedError } = await this.client.rpc('queueless_save_demo_state', { p_id: REMOTE_ROW_ID, p_payload: cloneSeed(), p_expected_revision: 0 });
    if (seedError) throw new Error('Could not initialize the Supabase queue. Apply the QNova migration and confirm staff access.');
    return this.load();
  }
  async save(state: QueueState): Promise<void> {
    const revision = state.revision ?? 0;
    if (this.currentRevision !== undefined && revision <= this.currentRevision) return;
    const { data, error } = await this.client.rpc('queueless_save_demo_state', { p_id: REMOTE_ROW_ID, p_payload: state, p_expected_revision: this.currentRevision ?? Math.max(0, revision - 1) });
    if (error) throw new Error('Could not save the shared queue. Check the Supabase RPC migration and database policies.');
    if (data && data.ok === false) throw new Error('The queue changed elsewhere. Refresh the latest state before trying again.');
    this.currentRevision = revision;
  }
  async validateQr(state: QueueState, scannedValue: string) {
    const match = scannedValue.trim().match(/^queueless:\/\/token\/([a-f\d-]{36})\?proof=([a-f\d-]{36})$/i);
    if (!match) return { state, valid: false, message: 'QR proof is invalid.' };
    const { data, error } = await this.client.rpc('queueless_validate_qr', { p_token_id: match[1], p_proof: match[2] });
    if (error) throw new Error(`Server QR validation failed: ${error.message}`);
    if (!data?.ok) return { state, valid: false, message: data?.message ?? 'QR validation failed.' };
    this.currentRevision = Number(data.revision);
    return { state: await this.load(), valid: true, message: data.message ?? 'Token checked in.' };
  }
  subscribe(onChange: () => void): () => void {
    const channel = this.client.channel('queueless-state').on('postgres_changes', { event: '*', schema: 'public', table: 'queue_state', filter: `id=eq.${REMOTE_ROW_ID}` }, onChange).subscribe((status) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') console.error(`Supabase Realtime status: ${status}`);
    });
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
