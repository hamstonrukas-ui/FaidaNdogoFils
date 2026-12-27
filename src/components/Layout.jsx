import { useEffect } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useStore } from "../store.jsx";
import { Icon } from "./Icon.jsx";
import { NOM, SOUS_TITRE } from "../lib/brand.js";
import { hm } from "../lib/format.js";

// Barre du bas : les 4 pages les plus utilisées ; les autres sont dans « Menu »
const TABS = [["/", "Accueil", "home"], ["/ventes", "Ventes", "bag"], ["/achats", "Achats", "truck"], ["/caisse", "Caisse", "wallet"]];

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
  const inMain = TABS.some(([to]) => (to === "/" ? pathname === "/" : pathname.startsWith(to)));

  return (
    <>
      <header className="top">
        <div className="bar">
          <div className="brand">
            <span className="logo"><Icon name="bag" size={20} /></span>
            <div className="bt"><b>{NOM}</b><small>{SOUS_TITRE}</small></div>
          </div>
          <button className="iconbtn" onClick={logout} aria-label="Déconnexion" title="Déconnexion"><Icon name="logout" size={20} /></button>
        </div>
        <div className="day">
          <span className={"pill " + (J ? "open" : "closed")}>{J ? "Journée ouverte · " + hm(J.o) : "Aucune journée ouverte"}</span>
          <span className={"sync " + (alert ? "st-off" : "")}>
            {status}{online && (sync === "error" || sync === "offline") && <> <button className="link" onClick={retry}>Réessayer</button></>}
          </span>
        </div>
      </header>
      <main>
        {!online && <div className="msg warn">Mode hors ligne : vous pouvez continuer à travailler. Tout sera envoyé automatiquement dès que la connexion reviendra.</div>}
        {msg && <div className={"msg " + (msg.kind === "ok" ? "ok" : "")} role="alert">{msg.t}</div>}
        <Outlet />
      </main>
      <nav className="tabbar" aria-label="Navigation principale">
        {TABS.map(([to, t, ic]) => (
          <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => (isActive ? "on" : "")}><Icon name={ic} /><span>{t}</span></NavLink>
        ))}
        <NavLink to="/menu" className={() => (inMain ? "" : "on")}><Icon name="grid" /><span>Menu</span></NavLink>
      </nav>
    </>
  );
}
