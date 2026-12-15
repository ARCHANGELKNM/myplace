export function getDisplayName(user) {
  if (!user) return "";
  const name = [user.given_name, user.family_name].filter(Boolean).join(" ").trim();
  return name || user.email || "";
}

export function getInitials(user) {
  const name = getDisplayName(user);
  if (!name) return "?";
  const parts = name.includes("@") ? [name] : name.split(/\s+/);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}
