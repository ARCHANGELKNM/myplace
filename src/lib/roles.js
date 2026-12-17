export const ROLE_KEYS = {
  TENANT: "tenant",
  LANDLORD: "landlord",
};

export const LANDLORD_ROLES = [ROLE_KEYS.LANDLORD];

export const ROLE_COOKIE = "nestora-user-roles";

export function parseRoleCookie(value) {
  if (!value) return { tenant: true, landlord: true };

  // New format: JSON array of role keys, e.g. ["tenant","landlord"]
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      const keys = normalizeRoleKeys(parsed);
      return {
        tenant: keys.includes(ROLE_KEYS.TENANT) || keys.length === 0,
        landlord: keys.includes(ROLE_KEYS.LANDLORD) || keys.length === 0,
      };
    }
  } catch {
    // fall through to legacy formats
  }

  // Legacy single-role cookie: "tenant" | "landlord"
  const legacy = String(value).toLowerCase();
  if (legacy === ROLE_KEYS.TENANT) return { tenant: true, landlord: true };
  if (legacy === ROLE_KEYS.LANDLORD) return { tenant: true, landlord: true };

  // Legacy comma-separated: "tenant,landlord"
  const keys = normalizeRoleKeys(String(value).split(/,/));
  if (keys.length === 0) return { tenant: true, landlord: true };
  return {
    tenant: true,
    landlord: keys.includes(ROLE_KEYS.LANDLORD) || keys.includes(ROLE_KEYS.TENANT),
  };
}

export function serializeRoleCookie({ tenant, landlord }) {
  return JSON.stringify(
    [tenant && ROLE_KEYS.TENANT, landlord && ROLE_KEYS.LANDLORD].filter(Boolean),
  );
}

export function hasLandlord(roles) {
  return Boolean(roles?.landlord);
}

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
