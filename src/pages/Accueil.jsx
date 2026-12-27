import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store.jsx";
import DepenseForm from "../components/DepenseForm.jsx";
import { Kpi, StaleBanner, StartDayForm } from "../components/ui.jsx";
import { dayStats, dueCount, tiroirJour } from "../lib/data.js";
import { dl, fm, hm } from "../lib/format.js";
import { Icon } from "../components/Icon.jsx";
import { SECTIONS } from "../lib/brand.js";

// Accès rapide (le menu complet est dans l'onglet « Menu »)
const FAST = ["/ventes", "/achats", "/dettes", "/depenses", "/stock", "/cloture"];
const ITEMS = SECTIONS.flatMap((x) => x.items).filter((it) => FAST.includes(it[0]));

export default function Accueil() {
  const { S, c, J, taux } = useStore();
  const [showDep, setShowDep] = useState(false);
  const due = dueCount(S);
  const s = J && dayStats(S, J, c);
  const ca = c.caIn + c.tp; // chiffre d'affaires = argent ajouté en caisse + bénéfices cumulés
  return (
    <>
      <h1>Accueil</h1>
      <StaleBanner />
      {!taux && <div className="msg warn">Le taux de change n’est pas défini : les montants en dollars ne s’affichent pas. <Link to="/parametres">Définir le taux</Link></div>}
      {due > 0 && <div className="msg warn">{due} dette(s) à réclamer aujourd’hui ou en retard. <Link to="/dettes">Voir les dettes</Link></div>}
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
