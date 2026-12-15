export const ROLE_KEYS = {
  TENANT: "tenant",
  LANDLORD: "landlord",
};

export const LANDLORD_ROLES = [ROLE_KEYS.LANDLORD];

export const ROLE_COOKIE = "nestora-user-role";

export const INTENDED_ROLE_COOKIE = "nestora-intended-role";

export const SELF_SERVE_ROLES = [ROLE_KEYS.TENANT, ROLE_KEYS.LANDLORD];

export function isSelfServeRole(value) {
  return SELF_SERVE_ROLES.includes(value);
}

export function getCookieRoleKeys() {
  if (typeof document === "undefined") return [];
  const match = document.cookie.match(new RegExp(`(?:^|; )${ROLE_COOKIE}=([^;]*)`));
  if (!match) return [];
  const value = decodeURIComponent(match[1]);
  return isSelfServeRole(value) ? [value] : [];
}

export function setIntendedRoleCookie(role) {
  if (typeof document === "undefined" || !isSelfServeRole(role)) return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${INTENDED_ROLE_COOKIE}=${role}; Path=/; Max-Age=${60 * 60 * 24}; SameSite=Lax${secure}`;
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
