/** Savol varianti tartib raqamini A, B, C, … harfiga aylantiradi (0 → A). */
export function optionLetter(index) {
  const i = Number(index);
  if (!Number.isInteger(i) || i < 0) return "?";
  if (i > 25) return String(i + 1);
  return String.fromCharCode(65 + i);
}
