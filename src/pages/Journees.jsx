import { Link, useParams } from "react-router-dom";
import { useStore } from "../store.jsx";
import { Kpi, Li } from "../components/ui.jsx";
import { art, dayStats, departDe } from "../lib/data.js";
import { dl, fm, hm, qf } from "../lib/format.js";

function EcBadge({ j }) {
  if (!j.f) return <span className="badge ok">Ouverte</span>;
  if (Math.abs(j.ec) < 0.005) return <span className="badge">Caisse exacte</span>;
  return j.ec < 0 ? <span className="badge rd">Manquant {fm(-j.ec)}</span> : <span className="badge gd">Surplus {fm(j.ec)}</span>;
}

function Detail({ j }) {
  const { S, c } = useStore();
  const s = dayStats(S, j, c), open = !j.f;
  const mode = (v) => (v.mode === "dette" ? (v.paid ? "dette payée" : "dette · " + v.client) : v.mode === "perte" ? "perte" : "comptant");
  return (
    <>
      <p><Link to="/journees">← Toutes les journées</Link></p>
      <h1>{dl(j.o)}</h1>
      <p className="mu">{open ? "Ouverte depuis " + hm(j.o) : "Ouverte à " + hm(j.o) + " · clôturée à " + hm(j.f)}</p>
      <div className="grid">
        <Kpi label="Caisse à l’ouverture" amount={j.co} />
        {j.fo != null && <Kpi label="Fond de change" amount={j.fo} />}
        <Kpi label="Ventes" amount={s.tot} />
        <Kpi label="Bénéfice" amount={s.ben} />
        <Kpi label="Achats" amount={s.ach} />
        <Kpi label="Dépenses" amount={s.dep} />
        <Kpi label="Bénéfice net" amount={s.ben - s.dep} />
      </div>
      {!open && (
        <>
          <h2>Clôture</h2>
          <div className="card">
            <Li a={j.fo != null ? "Attendu dans le tiroir" : "Recette attendue"} amount={j.exp} />
            <Li a={j.fo != null ? "Compté dans le tiroir (retourné en caisse)" : "Recette comptée"} amount={j.cash} />
            <Li a="Écart" b={Math.abs(j.ec) < 0.005 ? "Aucun" : (j.ec < 0 ? "Manquant " : "Surplus ") + fm(Math.abs(j.ec))} cls={j.ec < -0.005 ? "z" : ""} />
            <p style={{ margin: "10px 0 0" }}>{j.note}</p>
          </div>
        </>
      )}
      <h2>Ventes</h2>
      {s.vs.length ? <div className="card">{s.vs.map((v) => <Li key={v.id} a={<>{art(S, v.a)?.n ?? "?"} × {qf(v.q)} <span className="mu">{mode(v)}</span></>} amount={v.q * v.p} />)}</div> : <p className="mu">Aucune vente.</p>}
      <h2>Achats</h2>
      {s.ops.length ? <div className="card">{s.ops.map((o) => <Li key={o.id} a={<>{o.i || "Achat"} <span className="mu">{o.src === "apport" ? "apport externe" : "caisse"} · {o.status}</span></>} amount={o.m} />)}</div> : <p className="mu">Aucun achat.</p>}
      <h2>Dépenses</h2>
      {s.deps.length ? <div className="card">{s.deps.map((x) => <Li key={x.id} a={<>{x.cat}{x.i ? " · " + x.i : ""} <span className="mu">{x.src === "tiroir" ? "tiroir" : "caisse"}</span></>} amount={x.m} />)}</div> : <p className="mu">Aucune dépense.</p>}
      <h2>Mouvements de caisse</h2>
      {s.mv.length ? <div className="card">{s.mv.map((x) => <Li key={x.id} a={x.i || "Entrée"} amount={x.m} signed />)}</div> : <p className="mu">Aucun mouvement.</p>}
      {!open && j.stock && Object.keys(j.stock).length > 0 && (
        <>
          <h2>Stock compté à la clôture</h2>
          <div className="card">{Object.keys(j.stock).map((a) => <Li key={a} a={art(S, a)?.n ?? "?"} b={qf(j.stock[a])} />)}</div>
        </>
      )}
    </>
  );
}

export default function Journees() {
  const { S, c } = useStore();
  const { id } = useParams();
  const j = id && S.journees.find((x) => x.id === id);
  if (j) return <Detail j={j} />;
  return (
    <>
      <h1>Journées</h1>
      {!S.journees.length && <p className="mu">Aucune journée pour le moment. Commencez la première depuis l’Accueil.</p>}
      {S.journees.slice().sort((a, b) => b.o - a.o).map((x) => {
        const s = dayStats(S, x, c);
        return (
          <Link key={x.id} className="tile" style={{ marginBottom: 10 }} to={"/journees/" + x.id}>
            <div className="row"><b>{dl(x.o)}</b><span>{x.o < (departDe(S)?.d ?? 0) && <span className="badge gd">Essai</span>} <EcBadge j={x} /></span></div>
            <small>Ventes {fm(s.tot)} · Bénéfice {fm(s.ben)} · Achats {fm(s.ach)}</small>
          </Link>
        );
      })}
    </>
  );
}
