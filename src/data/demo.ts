import type { QueueState } from '../types';

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

export const DEMO_STATE: QueueState = {
  updatedAt: new Date().toISOString(),
  locations: [
    { id: 'northstar', name: 'AIIMS Gorakhpur (Demo)', shortName: 'AIIMS Gorakhpur', category: 'Healthcare', address: 'Kunraghat, Gorakhpur', area: 'Gorakhpur', rating: 4.8, openUntil: '6:00 PM', accent: 'blue', icon: 'health', counters: ['ns-general', 'ns-lab', 'ns-pharmacy'] },
    { id: 'city-hub', name: 'Gorakhpur District Collectorate (Demo)', shortName: 'Gorakhpur District Collectorate (Demo)', category: 'Government', address: 'Golghar, Gorakhpur', area: 'Gorakhpur', rating: 4.6, openUntil: '5:30 PM', accent: 'violet', icon: 'civic', counters: ['cs-documents', 'cs-licences', 'cs-payments'] },
    { id: 'first-national', name: 'State Bank of India, Gorakhpur (Demo)', shortName: 'SBI Gorakhpur', category: 'Banking', address: 'Golghar, Gorakhpur', area: 'Gorakhpur', rating: 4.7, openUntil: '4:00 PM', accent: 'emerald', icon: 'bank', counters: ['fn-cash', 'fn-accounts'] },
    { id: 'eastside', name: 'Deen Dayal Upadhyaya Gorakhpur University (Demo)', shortName: 'Deen Dayal Upadhyaya Gorakhpur University (Demo)', category: 'Education', address: 'Civil Lines, Gorakhpur', area: 'Gorakhpur', rating: 4.9, openUntil: '5:00 PM', accent: 'amber', icon: 'school', counters: ['eu-admissions', 'eu-records'] },
  ],
  counters: [
    { id: 'ns-general', locationId: 'northstar', label: 'Counter 01', service: 'OPD registration / General medicine', prefix: 'H', avgServiceMins: 7, servedToday: 64, nextNumber: 142, status: 'open' },
    { id: 'ns-lab', locationId: 'northstar', label: 'Counter 02', service: 'Laboratory registration', prefix: 'L', avgServiceMins: 5, servedToday: 48, nextNumber: 88, status: 'open' },
    { id: 'ns-pharmacy', locationId: 'northstar', label: 'Counter 03', service: 'Pharmacy', prefix: 'P', avgServiceMins: 3, servedToday: 91, nextNumber: 207, status: 'open' },
    { id: 'cs-documents', locationId: 'city-hub', label: 'Document desk', service: 'Citizen certificates & records', prefix: 'D', avgServiceMins: 9, servedToday: 37, nextNumber: 63, status: 'open' },
    { id: 'cs-licences', locationId: 'city-hub', label: 'Licensing desk', service: 'Licences & permits', prefix: 'C', avgServiceMins: 11, servedToday: 28, nextNumber: 45, status: 'open' },
    { id: 'cs-payments', locationId: 'city-hub', label: 'Payments desk', service: 'Fees & payments', prefix: 'G', avgServiceMins: 4, servedToday: 55, nextNumber: 101, status: 'open' },
    { id: 'fn-cash', locationId: 'first-national', label: 'Teller 01', service: 'Cash & deposits (demo)', prefix: 'B', avgServiceMins: 6, servedToday: 73, nextNumber: 120, status: 'open' },
    { id: 'fn-accounts', locationId: 'first-national', label: 'Service desk', service: 'Accounts & support', prefix: 'A', avgServiceMins: 10, servedToday: 29, nextNumber: 54, status: 'open' },
    { id: 'eu-admissions', locationId: 'eastside', label: 'Admissions', service: 'Admission and enrolment', prefix: 'U', avgServiceMins: 8, servedToday: 42, nextNumber: 73, status: 'open' },
    { id: 'eu-records', locationId: 'eastside', label: 'Records office', service: 'Student records and certificates', prefix: 'R', avgServiceMins: 5, servedToday: 34, nextNumber: 59, status: 'open' },
  ],
  tokens: [
    { id: 'demo-h-138', counterId: 'ns-general', number: 'H-138', customerName: 'Aarav Mehta', createdAt: minutesAgo(31), status: 'called', origin: 'demo', priority: 'standard' },
    { id: 'demo-h-139', counterId: 'ns-general', number: 'H-139', customerName: 'Maya Chen', createdAt: minutesAgo(24), status: 'waiting', origin: 'demo', priority: 'standard' },
    { id: 'demo-h-140', counterId: 'ns-general', number: 'H-140', customerName: 'Kabir Shah', createdAt: minutesAgo(19), status: 'waiting', origin: 'demo', priority: 'priority' },
    { id: 'demo-h-141', counterId: 'ns-general', number: 'H-141', customerName: 'Sofia Patel', createdAt: minutesAgo(11), status: 'waiting', origin: 'demo', priority: 'standard' },
    { id: 'demo-h-137', counterId: 'ns-general', number: 'H-137', customerName: 'Ishaan Rao', createdAt: minutesAgo(43), status: 'completed', origin: 'demo', priority: 'standard' },
    { id: 'demo-l-085', counterId: 'ns-lab', number: 'L-085', customerName: 'Riya Das', createdAt: minutesAgo(21), status: 'called', origin: 'demo', priority: 'standard' },
    { id: 'demo-l-086', counterId: 'ns-lab', number: 'L-086', customerName: 'Noah Williams', createdAt: minutesAgo(13), status: 'waiting', origin: 'demo', priority: 'standard' },
    { id: 'demo-l-087', counterId: 'ns-lab', number: 'L-087', customerName: 'Anika Bose', createdAt: minutesAgo(8), status: 'waiting', origin: 'demo', priority: 'standard' },
    { id: 'demo-p-205', counterId: 'ns-pharmacy', number: 'P-205', customerName: 'Leo Martin', createdAt: minutesAgo(15), status: 'waiting', origin: 'demo', priority: 'standard' },
    { id: 'demo-p-206', counterId: 'ns-pharmacy', number: 'P-206', customerName: 'Zara Iqbal', createdAt: minutesAgo(7), status: 'waiting', origin: 'demo', priority: 'standard' },
    { id: 'demo-d-061', counterId: 'cs-documents', number: 'D-061', customerName: 'Ethan Park', createdAt: minutesAgo(29), status: 'called', origin: 'demo', priority: 'standard' },
    { id: 'demo-d-062', counterId: 'cs-documents', number: 'D-062', customerName: 'Priya Nair', createdAt: minutesAgo(17), status: 'waiting', origin: 'demo', priority: 'priority' },
    { id: 'demo-c-044', counterId: 'cs-licences', number: 'C-044', customerName: 'Omar Khan', createdAt: minutesAgo(35), status: 'waiting', origin: 'demo', priority: 'standard' },
    { id: 'demo-c-043', counterId: 'cs-licences', number: 'C-043', customerName: 'Mina Kim', createdAt: minutesAgo(48), status: 'completed', origin: 'demo', priority: 'standard' },
    { id: 'demo-g-099', counterId: 'cs-payments', number: 'G-099', customerName: 'Arjun Singh', createdAt: minutesAgo(14), status: 'waiting', origin: 'demo', priority: 'standard' },
    { id: 'demo-b-118', counterId: 'fn-cash', number: 'B-118', customerName: 'Grace Lee', createdAt: minutesAgo(27), status: 'called', origin: 'demo', priority: 'standard' },
    { id: 'demo-b-119', counterId: 'fn-cash', number: 'B-119', customerName: 'Theo Jackson', createdAt: minutesAgo(16), status: 'waiting', origin: 'demo', priority: 'standard' },
    { id: 'demo-a-052', counterId: 'fn-accounts', number: 'A-052', customerName: 'Nisha Verma', createdAt: minutesAgo(25), status: 'waiting', origin: 'demo', priority: 'standard' },
    { id: 'demo-u-070', counterId: 'eu-admissions', number: 'U-070', customerName: 'Sam Rivera', createdAt: minutesAgo(22), status: 'called', origin: 'demo', priority: 'standard' },
    { id: 'demo-u-071', counterId: 'eu-admissions', number: 'U-071', customerName: 'Elena Petrova', createdAt: minutesAgo(12), status: 'waiting', origin: 'demo', priority: 'standard' },
    { id: 'demo-r-057', counterId: 'eu-records', number: 'R-057', customerName: 'Jay Patel', createdAt: minutesAgo(10), status: 'waiting', origin: 'demo', priority: 'standard' },
  ],
  activity: [
    { id: 'act-1', label: 'Token H-138 called', detail: 'General consultation · AIIMS Gorakhpur', time: '2 min ago', kind: 'called' },
    { id: 'act-2', label: 'Token B-118 called', detail: 'Cash & deposits · State Bank of India, Gorakhpur (Demo)', time: '5 min ago', kind: 'called' },
    { id: 'act-3', label: 'Token U-071 booked', detail: 'Admissions · Deen Dayal Upadhyaya Gorakhpur University (Demo)', time: '8 min ago', kind: 'booked' },
    { id: 'act-4', label: 'Token C-043 completed', detail: 'Licences & permits · Gorakhpur District Collectorate (Demo)', time: '11 min ago', kind: 'completed' },
  ],
};
