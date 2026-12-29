import { parsePhoneNumberFromString } from "libphonenumber-js/min";

const PHONE_AUTH_DOMAIN = "phone.grassroots.invalid";

// Any country's number → "+<country><number>", or "" when it is not a real one.
// `iso` is the country chosen on screen. Without it, local numbers are read as
// Zimbabwean, which is how the first accounts were made.
export function normalizePhone(value = "", iso = "ZW") {
  let text = String(value || "").trim();
  if (!text) return "";
  if (/^\s*00/.test(text)) text = `+${text.trim().slice(2)}`;
  const digits = text.replace(/\D/g, "");
  if (!text.startsWith("+") && iso === "ZW" && /^2637\d{8}$/.test(digits)) text = `+${digits}`;
  const phone = parsePhoneNumberFromString(text, iso);
  if (phone?.isValid()) return phone.number;
  // Accounts made before worldwide numbers only needed this Zimbabwean shape.
  let local = digits;
  if (iso === "ZW" && local.startsWith("0")) local = `263${local.slice(1)}`;
  if (iso === "ZW" && /^7\d{8}$/.test(local)) local = `263${local}`;
  return /^2637\d{8}$/.test(local) ? `+${local}` : "";
}

export function phoneNumberToAuthEmail(value) {
  const phoneNumber = normalizePhone(value);
  return phoneNumber
    ? `${phoneNumber.slice(1)}@${PHONE_AUTH_DOMAIN}`
    : "";
}

export function isPhoneAuthEmail(value = "") {
  return String(value).toLowerCase().endsWith(`@${PHONE_AUTH_DOMAIN}`);
}

export function phoneNumberFromAuthEmail(value = "") {
  if (!isPhoneAuthEmail(value)) return "";
  const digits = String(value).split("@")[0];
  return /^[1-9]\d{6,14}$/.test(digits) ? `+${digits}` : "";
}

export function resolvePasswordAuthEmail(identifier = "") {
  const value = String(identifier).trim();
  if (value.includes("@")) return value.toLowerCase();
  return phoneNumberToAuthEmail(value);
}
