export const STAFF_ROLES = [
  "admin",
  "owner",
  "super_admin",
  "manager",
  "fulfilment",
  "support",
] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

export function isStaffRole(role: string | null | undefined): role is StaffRole {
  return STAFF_ROLES.includes(role as StaffRole);
}

export function isOwnerRole(role: string | null | undefined) {
  return role === "admin" || role === "owner" || role === "super_admin";
}

export function canManageCatalog(role: string | null | undefined) {
  return isOwnerRole(role) || role === "manager";
}

export function canManageOrders(role: string | null | undefined) {
  return isStaffRole(role);
}

export function canManageSupport(role: string | null | undefined) {
  return isStaffRole(role);
}

export function canViewAnalytics(role: string | null | undefined) {
  return isOwnerRole(role) || role === "manager";
}
