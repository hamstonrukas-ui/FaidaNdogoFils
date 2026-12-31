import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store.jsx";
import DepenseForm from "../components/DepenseForm.jsx";
import { Kpi, Money, StaleBanner, StartDayForm } from "../components/ui.jsx";
import { dayStats, dueCount, etagereOf, reserveOf, tiroirJour } from "../lib/data.js";
import { dl, fm, hm, qf } from "../lib/format.js";
import { Icon } from "../components/Icon.jsx";
import { JOUR_CONTROLE } from "../lib/controle.js";
import { MOIS, getObjectif, realise } from "../lib/objectifs.js";
import { GROUPES, chercher, grouper } from "../lib/classement.js";
import { SECTIONS } from "../lib/brand.js";

// Accès rapide (le menu complet est dans l'onglet « Menu »)
const FAST = ["/ventes", "/achats", "/dettes", "/depenses", "/stock", "/cloture"];
const ITEMS = SECTIONS.flatMap((x) => x.items).filter((it) => FAST.includes(it[0]));

export default function Accueil() {
  const { S, c, J, taux } = useStore();
  const [showDep, setShowDep] = useState(false);
  const [q, setQ] = useState(""); // recherche d'articles
  const due = dueCount(S);
  const s = J && dayStats(S, J, c);
  const now = new Date(), objMois = getObjectif(S, now.getFullYear(), "mois", now.getMonth() + 1);
  const vides = c.rows.filter((r) => reserveOf(S, c, r.a.id) > 0 && etagereOf(S, c, r.a.id) <= 0);
  const searching = q.trim() !== "";
  const groupes = grouper(S, chercher(c.rows, q));
  const trouves = groupes.gros.length + groupes.detail.length;
  const ca = c.caIn + c.tp; // chiffre d'affaires = argent ajouté en caisse + bénéfices cumulés
  return (
    <>
      <h1>Accueil</h1>
      <StaleBanner />
      {!taux && <div className="msg warn">Le taux de change n’est pas défini : les montants en dollars ne s’affichent pas. <Link to="/parametres">Définir le taux</Link></div>}
      {due > 0 && <div className="msg warn">{due} dette(s) à réclamer aujourd’hui ou en retard. <Link to="/dettes">Voir les dettes</Link></div>}
      {vides.length > 0 && <div className="msg warn">Étagère vide : {vides.map((r) => r.a.n).join(", ")}. <Link to="/detail">Recharger depuis le stock détails</Link></div>}
      {now.getDay() === JOUR_CONTROLE && !(S.controles || []).some((x) => new Date(x.d).toDateString() === now.toDateString()) && <div className="msg warn">C’est jeudi : grand jour de contrôle. <Link to="/controle">Faire le contrôle</Link></div>}
      {!J ? (
        <>
          <div className="card">
            <b>Aucune journée ouverte</b>
            <p className="mu">En arrivant au magasin, commencez la journée. Les ventes et les achats y seront classés, puis vous la clôturerez le soir.</p>
            <StartDayForm />
          </div>
          <div className="grid">
            <Kpi big label="Chiffre d’affaires" amount={ca} sub={`Argent ajouté ${fm(c.caIn)} + bénéfices cumulés ${fm(c.tp)}`} />
            <Kpi label="Argent en caisse" amount={c.caisse} />
            <Kpi label="À encaisser (dettes)" amount={c.dette} />
            <Kpi label="Valeur du stock" amount={c.sv} />
          </div>
        </>
      ) : (
        <>
          <div className="card open">
            <div className="row"><b>Journée ouverte</b><span className="mu">depuis {hm(J.o)}</span></div>
            <div className="mu">{dl(J.o)}</div>
            {showDep ? (
              <>
                <h3>Nouvelle dépense</h3>
                <DepenseForm onDone={() => setShowDep(false)} onCancel={() => setShowDep(false)} />
              </>
            ) : (
              <div className="actions">
                <Link className="btn" to="/cloture">Clôturer la journée</Link>
                <button className="ghost" onClick={() => setShowDep(true)}>Enregistrer une dépense</button>
              </div>
            )}
          </div>
          <div className="grid">
            <Kpi big label="Chiffre d’affaires" amount={ca} sub={`Argent ajouté ${fm(c.caIn)} + bénéfices cumulés ${fm(c.tp)}`} />
            <Kpi label="Argent en caisse" amount={c.caisse} />
            <Kpi label="Ventes du jour" amount={s.tot} />
            {J.fo != null && <Kpi label="Tiroir du jour" amount={tiroirJour(S, J)} sub={`Fond de change ${fm(J.fo)} + ventes encaissées`} />}
            <Kpi label="Bénéfice du jour" amount={s.ben} />
            <Kpi label="Achats du jour" amount={s.ach} />
            <Kpi label="Dépenses du jour" amount={s.dep} />
            <Kpi label="À encaisser (dettes)" amount={c.dette} />
          </div>
        </>
      )}
      <label htmlFor="recherche" style={{ marginTop: 22 }}>Rechercher un article</label>
      <input id="recherche" type="search" inputMode="search" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom de l’article…" />
      {searching && <div className="mu" style={{ marginTop: 6 }}>{trouves} article(s) trouvé(s) <button className="link" onClick={() => setQ("")}>Effacer</button></div>}
      {GROUPES.map(([k, titre, lib]) => (searching && groupes[k].length === 0 ? null : (
        <section key={k}>
          <h2>{titre} · {groupes[k].length}</h2>
          {groupes[k].length === 0 ? <p className="mu">Aucun article en {k === "gros" ? "gros" : "détail"}.</p> : (
            <div className="card">
              <div className="row mu" style={{ fontSize: 12, fontWeight: 700 }}><span>Article</span><span>{lib}</span></div>
              {groupes[k].map((r) => (
                <div className="row li" key={r.a.id}>
                  <span>
                    <b>{r.a.n}</b>
                    <span className={"mu " + (r.q <= 0 ? "z" : "")} style={{ display: "block" }}>{qf(r.q)} {r.a.u} en stock</span>
                  </span>
                  {r.a.pv != null ? <b className="num"><Money v={r.a.pv} /></b> : <span className="mu">non défini</span>}
                </div>
              ))}
            </div>
          )}
        </section>
      )))}
      {searching && trouves === 0 && <p className="mu">Aucun article ne correspond à « {q.trim()} ».</p>}
      {objMois && (
        <div className="card">
          <div className="row"><b>Objectif de {MOIS[now.getMonth()].toLowerCase()}</b><Link to="/objectifs">Voir</Link></div>
          {objMois.o && <p style={{ whiteSpace: "pre-wrap", margin: "8px 0" }}>{objMois.o}</p>}
          {objMois.c > 0 && <div className="row"><span className="mu">Ventes du mois</span><b className="num"><Money v={realise(S, now.getFullYear(), "mois", now.getMonth() + 1)} /></b></div>}
          {objMois.c > 0 && <div className="mu">Objectif : <Money v={objMois.c} /></div>}
        </div>
      )}
      <h2>Accès rapide</h2>
      <div className="tiles">
        {ITEMS.map(([to, t, d, ic]) => (
          <Link key={to} className="tile ic" to={to}>
            <span className="ico"><Icon name={ic} /></span>
            <span className="tt"><b>{t}</b><small>{d}</small></span>
          </Link>
        ))}
      </div>
      <p style={{ textAlign: "center" }}><Link to="/menu">Voir tout le menu</Link></p>
    </>
  );
}
