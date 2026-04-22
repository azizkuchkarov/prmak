export function getAvatarUrl(seed) {
  const s = encodeURIComponent((seed || "user").trim());
  return `https://api.dicebear.com/9.x/notionists/svg?seed=${s}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;
}

export function getInitials(fullName) {
  if (!fullName || !String(fullName).trim()) return "?";
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return fullName.slice(0, 2).toUpperCase();
}
