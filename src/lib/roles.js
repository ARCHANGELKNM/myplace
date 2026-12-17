export const ROLE_KEYS = {
  TENANT: "tenant",
  LANDLORD: "landlord",
};

export const LANDLORD_ROLES = [ROLE_KEYS.LANDLORD];

export function normalizeRoleKeys(roles) {
  if (!Array.isArray(roles)) return [];
  const keys = roles
    .map((role) => {
      if (typeof role === "string") return role;
      return role?.key || role?.name || null;
    })
    .filter(Boolean)
    .map((key) => String(key).toLowerCase());
  return [...new Set(keys)];
}

export function hasAnyRole(roleKeys, allowedRoles) {
  return allowedRoles.some((role) => roleKeys.includes(role));
}

export function roleLabel(roleKey) {
  return roleKey
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
