import { Business, Capability, CAPABILITY_PRESETS, UserRole, User } from '../types';

// Full access is only granted to accounts holding the 'admin' capability.
// Everyone else can only ever see/do what their capabilities allow.

type CapabilityUser = Partial<Pick<User, 'capabilities' | 'role'>> | null | undefined;

export const isAdmin = (user: CapabilityUser): boolean =>
  !!user && ((user as any).role === 'System Admin' || (user.capabilities || []).includes('admin'));

export const can = (user: CapabilityUser, cap: Capability): boolean => {
  if (!user) return false;
  if ((user as any).role === 'System Admin') return true;
  const caps = (user as any).capabilities || [];
  if (caps.includes('admin')) return true;
  return caps.includes(cap);
};

export const hasAny = (user: CapabilityUser, caps: Capability[]): boolean =>
  caps.some((c) => can(user, c));

/**
 * Businesses an account is allowed to open. Administrators always see every
 * business. Staff only see the businesses chosen by the administrator; older
 * staff accounts without an assignment keep the business already open so an
 * upgrade never exposes a second shop by accident.
 */
export const accessibleBusinessIds = (
  user: CapabilityUser,
  businesses: Business[],
  fallbackActiveId?: string
): string[] => {
  if (isAdmin(user)) return businesses.map((b) => b.id);
  const assigned = (user as User | null | undefined)?.assignedBusinessIds;
  if (Array.isArray(assigned) && assigned.length > 0) {
    return businesses.filter((b) => assigned.includes(b.id)).map((b) => b.id);
  }
  if (fallbackActiveId && businesses.some((b) => b.id === fallbackActiveId)) {
    return [fallbackActiveId];
  }
  return [];
};

export const canAccessBusiness = (
  user: CapabilityUser,
  businessId: string,
  businesses: Business[],
  fallbackActiveId?: string
): boolean => accessibleBusinessIds(user, businesses, fallbackActiveId).includes(businessId);

// Sensible default capabilities for a given preset role.
export const defaultCapabilitiesFor = (role: UserRole): Capability[] => {
  const preset = CAPABILITY_PRESETS[role];
  if (preset) return [...preset];
  if (role === 'System Admin') return [...(CAPABILITY_PRESETS['System Admin'] as Capability[])];
  return ['sell', 'view_sales', 'customers', 'receipts', 'printer_settings'];
};
