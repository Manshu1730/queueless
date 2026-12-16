export type ServiceCategory = 'Healthcare' | 'Government' | 'Banking' | 'Education';
export type TokenStatus = 'waiting' | 'called' | 'completed' | 'cancelled';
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
  status: TokenStatus;
  origin: TokenOrigin;
  priority: 'standard' | 'priority';
}

export interface QueueActivity {
  id: string;
  label: string;
  detail: string;
  time: string;
  kind: 'booked' | 'called' | 'completed' | 'cancelled';
}

export interface QueueState {
  locations: ServiceLocation[];
  counters: ServiceCounter[];
  tokens: QueueToken[];
  activity: QueueActivity[];
  updatedAt: string;
}

export interface BookTokenInput {
  counterId: string;
  customerName: string;
}
