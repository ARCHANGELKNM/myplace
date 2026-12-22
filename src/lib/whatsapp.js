/** WhatsApp helpers: click-to-chat links and pre-filled viewing messages. */

/** Strip everything except digits and a leading plus, e.g. "(082) 123-4567" -> "27821234567". */
export function normalizeWhatsappPhone(phone) {
  if (!phone) return "";
  const digits = String(phone).replace(/[^0-9+]/g, "");
  // Drop a leading "+" — wa.me wants bare international digits.
  return digits.startsWith("+") ? digits.slice(1) : digits;
}

/** Build a WhatsApp click-to-chat URL (opens wa.me in the user's app/browser). */
export function whatsappUrl(phone, text) {
  const number = normalizeWhatsappPhone(phone);
  if (!number) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(text ?? "")}`;
}

/** Pre-filled message a landlord sends the tenant to confirm a viewing. */
export function landlordConfirmationMessage({ propertyName, address, city, date, time, reference }) {
  const prettyDate = new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  return [
    `*Nestora viewing confirmed* 🏠`,
    `Property: ${propertyName}`,
    `Address: ${address}, ${city}`,
    `Date: ${prettyDate}`,
    `Time: ${time}`,
    `Reference: ${reference}`,
    `Reply here to confirm or reschedule.`,
  ].join("\n");
}

/** Pre-filled message a tenant sends the landlord to request a viewing via WhatsApp. */
export function tenantRequestMessage({ propertyName, address, city, name, date, time, message, reference }) {
  const prettyDate = new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  return [
    `Hi, I'd like to book a viewing on Nestora.`,
    `Name: ${name}`,
    `Property: ${propertyName}`,
    `Address: ${address}, ${city}`,
    `Preferred date: ${prettyDate} at ${time}`,
    message ? `Message: ${message}` : null,
    `Reference: ${reference}`,
    null,
    `Thanks!`,
  ].filter(Boolean).join("\n");
}
