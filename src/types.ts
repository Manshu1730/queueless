export type ServiceCategory = 'Healthcare' | 'Government' | 'Banking' | 'Education';
export type TokenStatus = 'waiting' | 'approaching' | 'called' | 'serving' | 'completed' | 'skipped' | 'cancelled';
export type CounterStatus = 'open' | 'paused';
export type TokenOrigin = 'demo' | 'visitor';

export interface ServiceLocation {
  id: string;
  name: string;
  shortName: string;
  category: ServiceCategory;
  address: string;
  area: string;
  rating: number;
  openUntil: string;
  accent: string;
  icon: 'health' | 'civic' | 'bank' | 'school';
  counters: string[];
}

export interface ServiceCounter {
  id: string;
  locationId: string;
  label: string;
  service: string;
  prefix: string;
  avgServiceMins: number;
  serviceDurationsMins?: number[];
  servedToday: number;
  nextNumber: number;
  status: CounterStatus;
}

export interface QueueToken {
  id: string;
  counterId: string;
  number: string;
  customerName: string;
  createdAt: string;
  calledAt?: string;
  serviceStartedAt?: string;
  completedAt?: string;
  status: TokenStatus;
  origin: TokenOrigin;
  priority: 'standard' | 'priority';
  qrNonce?: string;
  qrValidatedAt?: string;
  expiresAt?: string;
}

export interface QueueActivity {
  id: string;
  label: string;
  detail: string;
  time: string;
  kind: 'booked' | 'approaching' | 'called' | 'serving' | 'completed' | 'skipped' | 'cancelled' | 'counter';
  createdAt?: string;
}

export interface QueueNotification {
  id: string;
  tokenId?: string;
  kind: 'booked' | 'approaching' | 'called' | 'delayed' | 'completed' | 'skipped' | 'counter';
  title: string;
  detail: string;
  createdAt: string;
  readAt?: string;
}

export interface QueueState {
  locations: ServiceLocation[];
  counters: ServiceCounter[];
  tokens: QueueToken[];
  activity: QueueActivity[];
  notifications?: QueueNotification[];
  updatedAt: string;
  revision?: number;
  demoMode?: boolean;
  demoStage?: 'ready' | 'booked' | 'advancing' | 'called' | 'completed';
}

export interface BookTokenInput {
  counterId: string;
  customerName: string;
}
