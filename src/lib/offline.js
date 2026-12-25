// Mode hors ligne : une copie des données est gardée sur l'appareil. Les modifications faites sans connexion
// y restent, puis sont envoyées automatiquement à Supabase dès que la connexion revient.
import { emptyS } from "./data.js";

const KEY = (uid) => "gm:cache:" + uid;
const LAST = "gm:last-user";

// pending = true : il reste des modifications pas encore envoyées
export function writeCache(st, uid, S, synced, pending) {
  try { st.setItem(KEY(uid), JSON.stringify({ v: 1, uid, S, synced, pending: !!pending, at: Date.now() })); return true; }
  catch { return false; }
}
export function readCache(st, uid) {
  try {
    const r = st.getItem(KEY(uid));
    if (!r) return null;
    const c = JSON.parse(r);
    if (c?.v !== 1 || !c.S || !c.synced) return null;
    return { ...c, S: { ...emptyS(), ...c.S }, synced: { ...emptyS(), ...c.synced } };
  } catch { return null; }
}
export function writeLastUser(st, u) { try { st.setItem(LAST, JSON.stringify({ id: u.id, email: u.email || "" })); } catch { /* ignoré */ } }
export function readLastUser(st) { try { return JSON.parse(st.getItem(LAST)); } catch { return null; } }
export function clearLastUser(st) { try { st.removeItem(LAST); } catch { /* ignoré */ } }
// Efface la session de connexion gardée par Supabase (utile quand on se déconnecte sans réseau)
export function clearAuthStorage(st) {
  try {
    Object.keys(st).filter((k) => k.startsWith("sb-") && k.endsWith("-auth-token")).forEach((k) => st.removeItem(k));
  } catch { /* ignoré */ }
}

export function isNetworkError(e) {
  const m = String(e?.message ?? e);
  return (typeof navigator !== "undefined" && navigator.onLine === false) || /failed to fetch|networkerror|network request failed|load failed|timeout|timed out|fetch/i.test(m);
}
export const isAuthError = (e) => /jwt|not authenticated|unauthorized|permission denied/i.test(String(e?.message ?? e));
export const withTimeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms))]);
