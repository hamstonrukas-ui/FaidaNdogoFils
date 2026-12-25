import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { sb } from "./lib/supabase.js";
import { calc, emptyS, openDay } from "./lib/data.js";
import { countPending, flushDiff, index, loadAll, toRows } from "./lib/sync.js";
import { applyDel, applyStart, checkDel, checkStart } from "./lib/actions.js";
import { clearAuthStorage, clearLastUser, isAuthError, isNetworkError, readCache, readLastUser, withTimeout, writeCache, writeLastUser } from "./lib/offline.js";

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const NO_NET = "Pas de connexion : la première connexion à Supabase nécessite du réseau.";
const friendly = (e) => (isNetworkError(e) ? NO_NET : e?.message || String(e));

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [S, setS] = useState(emptyS);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [sync, setSync] = useState("saved"); // saved | saving | offline | error
  const [syncMsg, setSyncMsg] = useState("");
  const [pending, setPending] = useState(0); // modifications pas encore envoyées à Supabase
  const [online, setOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine !== false);
  const [msg, setMsg] = useState(null);
  const [clo, setClo] = useState(null); // brouillon de la clôture en cours

  const Sref = useRef(S); Sref.current = S;
  const syncRef = useRef(sync); syncRef.current = sync;
  const pendingRef = useRef(0); pendingRef.current = pending;
  const snapRef = useRef(null), syncedRef = useRef(null);
  const flushing = useRef(false), again = useRef(false), needRefresh = useRef(false);

  // Connexion : la session est gardée sur l'appareil, on peut rouvrir l'application sans réseau
  useEffect(() => {
    if (!sb) { setBooting(false); return; }
    let alive = true;
    (async () => {
      let u = null, failed = false;
      try { const { data } = await withTimeout(sb.auth.getSession(), 8000); u = data?.session?.user ?? null; } catch { failed = true; }
      if (!u && (failed || navigator.onLine === false)) {
        const last = readLastUser(localStorage);
        if (last) u = { id: last.id, email: last.email, offline: true };
      }
      if (alive) { setUser(u); setBooting(false); }
    })();
    const { data } = sb.auth.onAuthStateChange((event, session) => {
      if (session?.user) setUser((prev) => (prev && prev.id === session.user.id && !prev.offline ? prev : session.user));
      else if (event === "SIGNED_OUT") setUser(null);
    });
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, []);
  useEffect(() => { if (user && !user.offline) writeLastUser(localStorage, user); }, [user?.id]);

  // Chargement des données : Supabase si possible, sinon la copie gardée sur l'appareil
  useEffect(() => {
    if (!user) { setReady(false); setS(emptyS()); snapRef.current = null; syncedRef.current = null; setClo(null); setPending(0); return; }
    let cancelled = false;
    const adopt = (cache, offline) => {
      snapRef.current = index(toRows(cache.synced)); syncedRef.current = cache.synced;
      needRefresh.current = true; // quand tout est envoyé, on relit Supabase (autres appareils)
      setS(cache.S); setReady(true); setSync(offline ? "offline" : "saving");
    };
    (async () => {
      setLoadError("");
      const cache = readCache(localStorage, user.id);
      if (cache?.pending) { if (!cancelled) adopt(cache, false); return; } // modifications à envoyer : on les garde
      try {
        const r = await withTimeout(loadAll(sb), 15000);
        if (cancelled) return;
        snapRef.current = r.snap; syncedRef.current = r.S; needRefresh.current = false;
        setS(r.S); setReady(true); setSync("saved");
      } catch (e) {
        if (cancelled) return;
        if (isNetworkError(e) && cache) adopt(cache, true);
        else setLoadError(isNetworkError(e) ? NO_NET.replace("la première connexion à Supabase nécessite du réseau", "et aucune donnée n’est enregistrée sur cet appareil") : e.message || String(e));
      }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  // Envoi à Supabase : seulement ce qui a changé. Sans réseau, tout reste sur l'appareil et on réessaie.
  const runFlush = useCallback(async () => {
    if (!sb || !snapRef.current) return;
    if (flushing.current) { again.current = true; return; }
    flushing.current = true;
    const sNow = Sref.current;
    try {
      if (countPending(snapRef.current, sNow) > 0) {
        const r = await withTimeout(flushDiff(sb, snapRef.current, sNow), 30000);
        snapRef.current = r.snap; syncedRef.current = sNow;
        setSyncMsg(r.logError ? "journal incomplet : " + r.logError : "");
      }
      setSync("saved");
      if (needRefresh.current && Sref.current === sNow) {
        const r = await withTimeout(loadAll(sb), 15000);
        if (Sref.current === sNow) { snapRef.current = r.snap; syncedRef.current = r.S; needRefresh.current = false; setS(r.S); }
      }
    } catch (e) {
      if (isNetworkError(e)) { setSync("offline"); setSyncMsg("connexion faible"); }
      else if (isAuthError(e)) { setSync("error"); setSyncMsg("session expirée : déconnectez-vous puis reconnectez-vous (vos modifications sont conservées)"); }
      else { setSync("error"); setSyncMsg(e.message || String(e)); }
    } finally {
      flushing.current = false;
      if (again.current) { again.current = false; runFlush(); }
    }
  }, []);

  // Copie sur l'appareil + compteur de modifications en attente
  useEffect(() => {
    if (!ready || !user || !snapRef.current) return;
    const p = countPending(snapRef.current, S);
    setPending(p);
    writeCache(localStorage, user.id, S, syncedRef.current, p > 0);
  }, [S, sync, ready, user?.id]);

  // Envoi automatique après chaque modification
  useEffect(() => {
    if (!ready || !snapRef.current) return;
    if (!countPending(snapRef.current, S) && !needRefresh.current) return;
    setSync((s) => (s === "offline" || s === "error" ? s : "saving"));
    const t = setTimeout(runFlush, 500);
    return () => clearTimeout(t);
  }, [S, ready, runFlush]);

  // Réessai automatique : au retour du réseau, puis toutes les 15 secondes tant qu'il reste quelque chose à envoyer
  useEffect(() => {
    const go = () => { if (ready && navigator.onLine !== false) runFlush(); };
    const on = () => { setOnline(true); go(); };
    const off = () => setOnline(false);
    const t = setInterval(() => {
      if (pendingRef.current > 0 || needRefresh.current || syncRef.current === "offline" || syncRef.current === "error") go();
    }, 15000);
    window.addEventListener("online", on); window.addEventListener("offline", off);
    return () => { clearInterval(t); window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, [ready, runFlush]);

  // Au retour sur la page, on relit les données (autre appareil) si tout est enregistré
  useEffect(() => {
    if (!ready) return;
    const onVis = async () => {
      if (document.visibilityState !== "visible" || flushing.current || syncRef.current !== "saved" || pendingRef.current > 0 || needRefresh.current) return;
      try { const r = await withTimeout(loadAll(sb), 15000); snapRef.current = r.snap; syncedRef.current = r.S; setS(r.S); } catch { /* on garde l'écran actuel */ }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [ready]);

  const notify = useCallback((t, kind = "err") => setMsg({ t, kind }), []);
  const mutate = useCallback((fn) => { setMsg(null); setS((prev) => { const n = structuredClone(prev); fn(n); return n; }); }, []);
  const c = useMemo(() => calc(S), [S]);
  const J = useMemo(() => openDay(S), [S]);
  const taux = S.params?.taux > 0 ? S.params.taux : 0;

  const startDay = (fo) => { const e = checkStart(c, fo); if (e) return notify(e); mutate((n) => applyStart(n, fo)); };
  const del = (kind, id) => { const e = checkDel(S, c, J, kind, id); if (e) return notify(e); mutate((n) => applyDel(n, kind, id)); };
  const signIn = async (email, password) => {
    try { const r = await sb.auth.signInWithPassword({ email, password }); return r.error ? friendly(r.error) : null; }
    catch (e) { return friendly(e); }
  };
  const signUp = async (email, password) => {
    try {
      const r = await sb.auth.signUp({ email, password });
      if (r.error) return friendly(r.error);
      return r.data.session ? null : "Compte créé. Confirmez votre e-mail, puis connectez-vous.";
    } catch (e) { return friendly(e); }
  };
  // Les données gardées sur l'appareil (et les modifications pas encore envoyées) sont conservées après la déconnexion
  const logout = async () => {
    clearLastUser(localStorage);
    try { await withTimeout(sb.auth.signOut(), 5000); } catch { /* sans réseau */ }
    clearAuthStorage(localStorage);
    setUser(null);
  };

  const value = { taux, user, booting, ready, loadError, S, c, J, mutate, notify, msg, setMsg, sync, syncMsg, online, pending, retry: runFlush, clo, setClo, startDay, del, signIn, signUp, logout };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
