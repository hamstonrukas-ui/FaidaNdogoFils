import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { sb } from "./lib/supabase.js";
import { calc, emptyS, openDay } from "./lib/data.js";
import { loadAll, flushDiff } from "./lib/sync.js";
import { applyDel, applyStart, checkDel, checkStart } from "./lib/actions.js";

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [S, setS] = useState(emptyS);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [sync, setSync] = useState("saved"); // saved | saving | error
  const [syncMsg, setSyncMsg] = useState("");
  const [msg, setMsg] = useState(null);
  const [clo, setClo] = useState(null); // brouillon de la clôture en cours

  const Sref = useRef(S); Sref.current = S;
  const syncRef = useRef(sync); syncRef.current = sync;
  const snapRef = useRef(null), flushing = useRef(false), again = useRef(false);

  // Connexion
  useEffect(() => {
    if (!sb) { setBooting(false); return; }
    sb.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setBooting(false); });
    const { data } = sb.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  // Chargement des données depuis les tables Supabase
  useEffect(() => {
    if (!user) { setReady(false); setS(emptyS()); snapRef.current = null; setClo(null); return; }
    let cancelled = false;
    (async () => {
      setLoadError("");
      try {
        const r = await loadAll(sb);
        if (cancelled) return;
        snapRef.current = r.snap; setS(r.S); setReady(true); setSync("saved");
      } catch (e) { if (!cancelled) setLoadError(e.message || String(e)); }
    })();
    return () => { cancelled = true; };
  }, [user?.id]);

  // Enregistrement automatique : on n'envoie que ce qui a changé
  const runFlush = useCallback(async () => {
    if (flushing.current) { again.current = true; return; }
    flushing.current = true;
    try {
      const r = await flushDiff(sb, snapRef.current, Sref.current);
      snapRef.current = r.snap; setSync("saved"); setSyncMsg(r.logError ? "journal incomplet : " + r.logError : "");
    } catch (e) { setSync("error"); setSyncMsg(e.message || String(e)); }
    finally { flushing.current = false; if (again.current) { again.current = false; runFlush(); } }
  }, []);
  useEffect(() => {
    if (!ready) return;
    setSync("saving");
    const t = setTimeout(runFlush, 500);
    return () => clearTimeout(t);
  }, [S, ready, runFlush]);

  // Au retour sur la page, on relit les données (autre appareil) si tout est enregistré
  useEffect(() => {
    if (!ready) return;
    const onVis = async () => {
      if (document.visibilityState !== "visible" || flushing.current || syncRef.current !== "saved") return;
      try { const r = await loadAll(sb); snapRef.current = r.snap; setS(r.S); } catch { /* on garde l'écran actuel */ }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [ready]);
  useEffect(() => {
    const warn = (e) => { if (syncRef.current !== "saved") { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const notify = useCallback((t, kind = "err") => setMsg({ t, kind }), []);
  const mutate = useCallback((fn) => { setMsg(null); setS((prev) => { const n = structuredClone(prev); fn(n); return n; }); }, []);
  const c = useMemo(() => calc(S), [S]);
  const J = useMemo(() => openDay(S), [S]);
  const taux = S.params?.taux > 0 ? S.params.taux : 0;

  const startDay = (fo) => { const e = checkStart(c, fo); if (e) return notify(e); mutate((n) => applyStart(n, fo)); };
  const del = (kind, id) => { const e = checkDel(S, c, J, kind, id); if (e) return notify(e); mutate((n) => applyDel(n, kind, id)); };
  const signIn = async (email, password) => (await sb.auth.signInWithPassword({ email, password })).error?.message ?? null;
  const signUp = async (email, password) => {
    const r = await sb.auth.signUp({ email, password });
    if (r.error) return r.error.message;
    return r.data.session ? null : "Compte créé. Confirmez votre e-mail, puis connectez-vous.";
  };
  const logout = () => sb.auth.signOut();

  const value = { taux, user, booting, ready, loadError, S, c, J, mutate, notify, msg, setMsg, sync, syncMsg, retry: runFlush, clo, setClo, startDay, del, signIn, signUp, logout };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
