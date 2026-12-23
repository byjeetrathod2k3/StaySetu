export type RoleName =
  | "guest"
  | "seeker"
  | "roommate_seeker"
  | "owner"
  | "property_manager"
  | "support_admin"
  | "moderator"
  | "verification_admin"
  | "super_admin"
  | "admin";

export type Permission =
  | "user:self"
  | "owner:manage"
  | "admin:overview"
  | "admin:users"
  | "admin:moderation"
  | "admin:verify"
  | "admin:reports"
  | "admin:imports"
  | "admin:seo"
  | "admin:ads"
  | "admin:audit"
  | "admin:roles";

const ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
  guest: [],
  seeker: ["user:self"],
  roommate_seeker: ["user:self"],
  owner: ["user:self", "owner:manage"],
  property_manager: ["user:self", "owner:manage"],
  support_admin: ["user:self", "admin:overview", "admin:reports", "admin:users"],
  moderator: ["user:self", "admin:overview", "admin:moderation", "admin:reports"],
  verification_admin: ["user:self", "admin:overview", "admin:verify"],
  super_admin: [
    "user:self",
    "owner:manage",
    "admin:overview",
    "admin:users",
    "admin:moderation",
    "admin:verify",
    "admin:reports",
    "admin:imports",
    "admin:seo",
    "admin:ads",
    "admin:audit",
    "admin:roles",
  ],
  admin: [
    "user:self",
    "owner:manage",
    "admin:overview",
    "admin:users",
    "admin:moderation",
    "admin:verify",
    "admin:reports",
    "admin:imports",
    "admin:seo",
    "admin:ads",
    "admin:audit",
    "admin:roles",
  ],
};

export function hasPermission(
  roles: string[] | undefined,
  permission: Permission
): boolean {
  if (!roles || roles.length === 0) return false;
  return roles.some((r) => {
    const perms = ROLE_PERMISSIONS[r as RoleName];
    return perms ? perms.includes(permission) : false;
  });
}

export function isAdminRole(roles: string[] | undefined): boolean {
  return hasPermission(roles, "admin:overview");
}

export function isOwnerRole(roles: string[] | undefined): boolean {
  return hasPermission(roles, "owner:manage");
}
