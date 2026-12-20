export type QueueRole = 'visitor' | 'staff' | 'admin';

export const roleCapabilities: Record<QueueRole, { canBrowse: boolean; canBook: boolean; canTrack: boolean; canOperateQueue: boolean; canManageSettings: boolean }> = {
  visitor: { canBrowse: true, canBook: true, canTrack: true, canOperateQueue: false, canManageSettings: false },
  staff: { canBrowse: true, canBook: false, canTrack: false, canOperateQueue: true, canManageSettings: false },
  admin: { canBrowse: true, canBook: true, canTrack: true, canOperateQueue: true, canManageSettings: true },
};

export const canAccessView = (role: QueueRole, view: string) => {
  if (view === 'admin') return roleCapabilities[role].canOperateQueue;
  if (view === 'demo') return role === 'admin';
  if (view === 'tokens') return roleCapabilities[role].canTrack;
  if (view === 'analytics') return role !== 'visitor';
  return true;
};
