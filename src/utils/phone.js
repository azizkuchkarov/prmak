export const PHONE_PREFIX = "+998";

export function digitsOnly(input) {
  return String(input ?? "").replace(/\D/g, "");
}

/**
 * +998XXXXXXXXX (9 ta raqam, odatda 9 bilan boshlanadi)
 * @param {string} input - to'liq yoki faqat milliy qism
 * @returns {string|null}
 */
export function normalizeUzbekPhone(input) {
  let d = digitsOnly(input);
  if (d.startsWith("998")) d = d.slice(3);
  if (d.length !== 9) return null;
  if (!d.startsWith("9")) return null;
  return `${PHONE_PREFIX}${d}`;
}

export function phoneValidator(_, value) {
  const v = typeof value === "string" ? value.trim() : "";
  if (!v) return Promise.reject("Telefon raqamini kiriting");
  const n = normalizeUzbekPhone(v.length === 9 ? `998${v}` : v);
  if (!n) {
    return Promise.reject("O'zbekiston raqami: 9 raqam, odatda 9 bilan boshlanadi (masalan 90…)");
  }
  return Promise.resolve();
}
