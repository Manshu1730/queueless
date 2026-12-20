import { describe, expect, it } from 'vitest';
import { canAccessView, roleCapabilities } from './permissions';

describe('role permissions', () => {
  it('keeps visitor access to queue discovery, booking and tracking only', () => {
    expect(roleCapabilities.visitor.canBrowse).toBe(true);
    expect(roleCapabilities.visitor.canBook).toBe(true);
    expect(canAccessView('visitor', 'tokens')).toBe(true);
    expect(canAccessView('visitor', 'analytics')).toBe(false);
    expect(canAccessView('visitor', 'admin')).toBe(false);
    expect(canAccessView('visitor', 'demo')).toBe(false);
  });
  it('allows staff to operate queues and view analytics but not admin-only demo controls', () => {
    expect(canAccessView('staff', 'admin')).toBe(true);
    expect(canAccessView('staff', 'analytics')).toBe(true);
    expect(canAccessView('staff', 'demo')).toBe(false);
    expect(roleCapabilities.staff.canManageSettings).toBe(false);
  });
  it('grants admin the full capability set', () => {
    expect(canAccessView('admin', 'demo')).toBe(true);
    expect(roleCapabilities.admin.canManageSettings).toBe(true);
  });
});
