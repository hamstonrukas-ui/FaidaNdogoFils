import { Link } from "react-router-dom";
import { useStore } from "../store.jsx";
import { Kpi, StaleBanner } from "../components/ui.jsx";
import { dayStats, dueCount } from "../lib/data.js";
import { dl, fm, hm } from "../lib/format.js";

const TILES = [["/ventes", "Ventes", "Vendre un article"], ["/achats", "Achats", "Acheter de la marchandise"], ["/caisse", "Caisse", "Argent en caisse"], ["/detail", "Détail", "Ouvrir un carton"], ["/dettes", "Dettes", "Clients à relancer"], ["/stock", "Stock", "Quantités et lots"], ["/articles", "Articles", "Créer des articles"], ["/journees", "Journées", "Historique"]];

export default function Accueil() {
  const { S, c, J, startDay } = useStore();
  const due = dueCount(S);
  const s = J && dayStats(S, J, c);
  return (
    <>
      <h1>Accueil</h1>
      <StaleBanner />
      {due > 0 && <div className="msg warn">{due} dette(s) à réclamer aujourd’hui ou en retard. <Link to="/dettes">Voir les dettes</Link></div>}
      {!J ? (
        <>
          <div className="card">
            <b>Aucune journée ouverte</b>
            <p className="mu">En arrivant au magasin, commencez la journée. Les ventes et les achats y seront classés, puis vous la clôturerez le soir.</p>
            <button onClick={startDay}>Commencer la journée</button>
          </div>
          <div className="grid">
            <Kpi big label="Argent en caisse" value={fm(c.caisse)} />
            <Kpi label="À encaisser (dettes)" value={fm(c.dette)} />
            <Kpi label="Valeur du stock" value={fm(c.sv)} />
          </div>
        </>
      ) : (
        <>
          <div className="card open">
            <div className="row"><b>Journée ouverte</b><span className="mu">depuis {hm(J.o)}</span></div>
            <div className="mu">{dl(J.o)}</div>
            <Link className="btn" to="/cloture">Clôturer la journée</Link>
          </div>
          <div className="grid">
            <Kpi big label="Argent en caisse" value={fm(c.caisse)} />
            <Kpi label="Ventes du jour" value={fm(s.tot)} />
            <Kpi label="Bénéfice du jour" value={fm(s.ben)} />
            <Kpi label="Achats du jour" value={fm(s.ach)} />
            <Kpi label="À encaisser (dettes)" value={fm(c.dette)} />
          </div>
        </>
      )}
      <div className="tiles">
        {TILES.map(([to, t, d]) => <Link key={to} className="tile" to={to}><b>{t}</b><small>{d}</small></Link>)}
      </div>
    </>
  );
}
