import { getKindeServerSession } from "@kinde-oss/kinde-auth-nextjs/server";
import { normalizeRoleKeys } from "@/lib/roles";

function issuerUrl() {
  return (process.env.KINDE_ISSUER_URL ?? "").replace(/\/$/, "");
}

export function isManagementConfigured() {
  return Boolean(
    process.env.KINDE_MANAGEMENT_CLIENT_ID &&
      process.env.KINDE_MANAGEMENT_CLIENT_SECRET &&
      issuerUrl(),
  );
}

let cachedToken = null;

async function getManagementAccessToken() {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.accessToken;
  }

  const response = await fetch(`${issuerUrl()}/oauth2/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      audience: `${issuerUrl()}/api`,
      grant_type: "client_credentials",
      client_id: process.env.KINDE_MANAGEMENT_CLIENT_ID ?? "",
      client_secret: process.env.KINDE_MANAGEMENT_CLIENT_SECRET ?? "",
    }),
  });

  if (!response.ok) {
    throw new Error(`Kinde Management token request failed (${response.status})`);
  }

  const data = await response.json();
  cachedToken = {
    accessToken: data.access_token,
    expiresAt: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
  return cachedToken.accessToken;
}

async function managementFetch(path, options = {}) {
  const accessToken = await getManagementAccessToken();
  const response = await fetch(`${issuerUrl()}/api/v1${path}`, {
    ...options,
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
      ...(options.headers ?? {}),
    },
  });

  if (!response.ok) {
    throw new Error(`Kinde Management API ${options.method ?? "GET"} ${path} failed (${response.status})`);
  }

  if (response.status === 204) return null;
  return response.json();
}

function personalOrgName(userId) {
  return `nestora:${userId}`;
}

function personalOrgHandle(userId) {
  return `nestora-${String(userId).replace(/[^a-zA-Z0-9]+/g, "-")}`.toLowerCase();
}

export async function getPersonalOrg(user) {
  if (!user?.id) return null;
  const { getUserOrganizations } = getKindeServerSession();
  const userOrganizations = await getUserOrganizations();
  const orgs = userOrganizations?.orgs ?? [];
  const expectedName = personalOrgName(user.id);
  const found = orgs.find((org) => org.name === expectedName);
  return found ? { code: found.code, name: found.name } : null;
}

export async function getStoredRoleKeys(user) {
  if (!isManagementConfigured() || !user?.id) return [];
  const org = await getPersonalOrg(user);
  if (!org) return [];
  const data = await managementFetch(
    `/organizations/${encodeURIComponent(org.code)}/users/${encodeURIComponent(user.id)}/roles`,
  );
  return normalizeRoleKeys(data?.roles ?? []);
}

async function listRoleIdsByKey() {
  const data = await managementFetch(`/roles?page_size=100`);
  const roles = data?.roles ?? [];
  return new Map(roles.map((role) => [String(role.key).toLowerCase(), role.id]));
}

export async function ensurePersonalOrg(user) {
  const existing = await getPersonalOrg(user);
  if (existing) return existing;

  const created = await managementFetch(`/organizations`, {
    method: "POST",
    body: JSON.stringify({
      name: personalOrgName(user.id),
      handle: personalOrgHandle(user.id),
    }),
  });

  const organization = created?.organization ?? created;
  const code = organization?.code;
  if (!code) {
    throw new Error("Kinde organization creation did not return a code");
  }

  await managementFetch(`/organizations/${encodeURIComponent(code)}/users`, {
    method: "POST",
    body: JSON.stringify({ users: [{ id: user.id }] }),
  });

  return { code, name: organization.name ?? personalOrgName(user.id) };
}

export async function setUserRole(user, orgCode, roleKey, enabled) {
  const roleIds = await listRoleIdsByKey();
  const roleId = roleIds.get(roleKey);
  if (!roleId) {
    throw new Error(`Kinde role "${roleKey}" does not exist`);
  }

  const base = `/organizations/${encodeURIComponent(orgCode)}/users/${encodeURIComponent(user.id)}/roles`;

  if (enabled) {
    await managementFetch(base, {
      method: "POST",
      body: JSON.stringify({ role_id: roleId }),
    });
  } else {
    await managementFetch(`${base}/${encodeURIComponent(roleId)}`, {
      method: "DELETE",
    });
  }
}
