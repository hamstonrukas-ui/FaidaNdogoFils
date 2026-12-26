import { useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useStore } from "../store.jsx";
import { hm } from "../lib/format.js";

const PAGES = [["/", "Accueil"], ["/journees", "Journées"], ["/articles", "Articles"], ["/caisse", "Caisse"], ["/achats", "Achats"], ["/depenses", "Dépenses"], ["/ventes", "Ventes"], ["/detail", "Détail"], ["/dettes", "Dettes"], ["/stock", "Stock"], ["/cloture", "Clôture"], ["/parametres", "Paramètres"]];

export default function Layout() {
  const { J, sync, syncMsg, retry, logout, msg, setMsg, online, pending } = useStore();
  const { pathname } = useLocation();
  useEffect(() => { setMsg(null); window.scrollTo(0, 0); }, [pathname, setMsg]);
  const wait = pending ? ` · ${pending} modification(s) en attente` : "";
  let status = "☁️ Synchronisé", alert = false;
  if (!online) { status = "📴 Hors ligne" + wait; alert = true; }
  else if (sync === "saving") status = "⏳ Enregistrement…";
  else if (sync === "offline") { status = "📶 Connexion faible" + wait; alert = true; }
  else if (sync === "error") { status = "⚠️ Non synchronisé : " + syncMsg; alert = true; }
  return (
    <>
      <header className="top">
        <div className="bar"><b>Gestion du magasin</b><button className="link" onClick={logout}>Déconnexion</button></div>
        <nav>
          {PAGES.map(([to, t]) => <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => (isActive ? "on" : "")}>{t}</NavLink>)}
        </nav>
        <div className={"day " + (J ? "open" : "closed")}>
          <b>{J ? "● Journée ouverte depuis " + hm(J.o) : "○ Aucune journée ouverte"}</b>
          <span className={"mu " + (alert ? "st-off" : "")}>{status}{online && (sync === "error" || sync === "offline") && <> <button className="link" onClick={retry}>Réessayer</button></>}</span>
        </div>
      </header>
      <main>
        {!online && <div className="msg warn">Mode hors ligne : vous pouvez continuer à travailler. Tout sera envoyé automatiquement dès que la connexion reviendra.</div>}
        {msg && <div className={"msg " + (msg.kind === "ok" ? "ok" : "")} role="alert">{msg.t}</div>}
        <Outlet />
      </main>
    </>
  );
}
