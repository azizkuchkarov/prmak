const TOKEN_KEY = "prmak_token";

/** Production: VITE_API_BASE_URL=https://api.sizning-domen.uz (oxirida / bo'lmasin) */
const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

const DEFAULT_TIMEOUT_MS = Number(import.meta.env.VITE_API_TIMEOUT_MS || 25_000);

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

function buildUrl(path) {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${API_BASE}${path}`;
}

/**
 * @param {string} path - masalan /api/auth/login
 * @param {RequestInit} [options]
 */
export async function api(path, options = {}) {
  const headers = {
    "Content-Type": "application/json",
    ...options.headers
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const url = buildUrl(path);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal
    });
  } catch (e) {
    clearTimeout(t);
    if (e.name === "AbortError") {
      throw new Error("Server javob bermadi (vaqt tugadi). Internetni tekshirib qayta urinib ko'ring.");
    }
    throw new Error("Tarmoq xatosi. Qayta urinib ko'ring.");
  }
  clearTimeout(t);

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.message || data.error || `So'rov xatosi (${res.status})`;
    throw new Error(msg);
  }
  return data;
}
