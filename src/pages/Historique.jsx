import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useStore } from "../store.jsx";
import { Li } from "../components/ui.jsx";
import { ArticleSelect } from "../components/Recherche.jsx";
import { historique } from "../lib/historique.js";
import { art } from "../lib/data.js";
import { dt, fm, hm, qf } from "../lib/format.js";

const FILTRES = [["", "Tous les mouvements"], ["achat", "Achats"], ["vente", "Ventes"], ["detail", "Détail"], ["reserve", "Réserve"], ["controle", "Contrôles"]];

export default function Historique() {
  const { S, c } = useStore();
  const { id = "" } = useParams();
  const go = useNavigate();
  const [filtre, setFiltre] = useState("");
  const a = art(S, id), h = a && historique(S, c, id);
  const liste = h ? h.mouvements.filter((m) => !filtre || m.type === filtre) : [];

  return (
    <>
      <h1>Historique d’un article</h1>
      <div className="card">
        <ArticleSelect value={id} onPick={(x) => go(x ? "/historique/" + x : "/historique", { replace: true })} items={S.articles.map((x) => ({ a: x }))} />
      </div>
      {h && (
        <>
          <div className="card">
            <Li a="Stock actuel" b={`${qf(h.stock)} ${a.u}`} />
            <Li a="Quantité achetée" b={qf(h.tot.achatQ)} />
            <Li a="Total des achats" amount={h.tot.achatM} />
            <Li a="Quantité vendue" b={qf(h.tot.venteQ)} />
            <Li a="Total des ventes" amount={h.tot.venteM} />
            <Li a="Bénéfice" amount={h.tot.benefice} />
          </div>
          <select value={filtre} onChange={(e) => setFiltre(e.target.value)} style={{ marginBottom: 12 }}>
            {FILTRES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
          {!liste.length && <p className="mu">Aucun mouvement.</p>}
          {liste.map((m, i) => (
            <div className="card" key={i}>
              <div className="row">
                <b>{m.titre}</b>
                {m.q !== 0 && <b className={"num " + (m.q < 0 ? "z" : "")}>{(m.q > 0 ? "+" : "") + qf(m.q)}</b>}
              </div>
              <div className="mu">{dt(m.t)} · {hm(m.t)}</div>
              <div className="mu">{m.info}</div>
              <div className="mu">Stock après : <b>{qf(m.reste)} {a.u}</b></div>
            </div>
          ))}
        </>
      )}
    </>
  );
}
