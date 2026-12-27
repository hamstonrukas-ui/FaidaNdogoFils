import { useState } from "react";
import { useStore } from "../store.jsx";
import { Money } from "../components/ui.jsx";
import { MOIS, TRIMESTRES, applyObjectif, checkObjectif, getObjectif, realise } from "../lib/objectifs.js";

const TXT = { whiteSpace: "pre-wrap", margin: "8px 0" };
const LIB = {
  annee: { o: "Vision et objectif global", s: "Stratégie générale", po: "Où voulez-vous amener l’entreprise ?", ps: "Les grandes actions pour y arriver" },
  trimestre: { o: "Objectif du trimestre", po: "Ce que vous voulez atteindre sur ces 3 mois" },
  mois: { o: "Objectif du mois", s: "Stratégie du mois", po: "Ce que vous voulez atteindre ce mois-ci", ps: "Comment : promotions, achats, clients à visiter…" },
};

// Une période (année, trimestre ou mois) : résumé, avec un formulaire pour la modifier
function Periode({ a, t, p, titre, sous, now }) {
  const { S, mutate, notify } = useStore();
  const lib = LIB[t], x = getObjectif(S, a, t, p);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ o: "", s: "", c: "" });
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));
  const edit = () => { setF({ o: x?.o || "", s: x?.s || "", c: x?.c != null ? String(x.c) : "" }); setOpen(true); };
  const save = () => {
    const g = { a, t, p, ...f };
    const e = checkObjectif(g);
    if (e) return notify(e);
    mutate((n) => applyObjectif(n, g));
    setOpen(false);
    notify("Enregistré.", "ok");
  };
  const real = realise(S, a, t, p), cible = x?.c ?? 0, pct = cible > 0 ? Math.round((real / cible) * 100) : 0;
  return (
    <div className={"card" + (now ? " open" : "")}>
      <div className="row"><b>{titre}</b>{now ? <span className="badge">en cours</span> : sous && <span className="mu">{sous}</span>}</div>
      {open ? (
        <>
          <label>{lib.o}</label>
          <textarea value={f.o} onChange={set("o")} placeholder={lib.po} />
          {lib.s && (
            <>
              <label>{lib.s}</label>
              <textarea value={f.s} onChange={set("s")} placeholder={lib.ps} />
            </>
          )}
          <label>Objectif de ventes (FC), facultatif</label>
          <input type="number" inputMode="decimal" step="1" value={f.c} onChange={set("c")} placeholder="Ex. 5000000" />
          <div className="mu" style={{ marginTop: 4 }}>Il sera comparé à vos ventes réelles de la période.</div>
          <button className="sm" onClick={save}>Enregistrer</button>
          <button className="sm ghost" onClick={() => setOpen(false)}>Annuler</button>
        </>
      ) : (
        <>
          {x?.o ? <p style={TXT}><b>{lib.o} :</b> {x.o}</p> : <p className="mu">Rien de défini pour l’instant.</p>}
          {lib.s && x?.s && <p style={TXT}><b>{lib.s} :</b> {x.s}</p>}
          {cible > 0 && (
            <>
              <div className="row"><span className="mu">Objectif de ventes</span><b className="num"><Money v={cible} /></b></div>
              <div className="row"><span className="mu">Réalisé</span><b className="num"><Money v={real} /></b></div>
              <div style={{ height: 10, borderRadius: 99, background: "var(--ac2)", overflow: "hidden", margin: "8px 0 4px" }}>
                <div style={{ height: "100%", width: Math.min(100, pct) + "%", background: "var(--ac)", borderRadius: 99 }} />
              </div>
              <div className="mu">{pct} % de l’objectif</div>
            </>
          )}
          <button className="sm ghost" onClick={edit}>{x ? "Modifier" : "Définir"}</button>
        </>
      )}
    </div>
  );
}

export default function Objectifs() {
  const today = new Date();
  const [a, setA] = useState(Math.max(2027, today.getFullYear()));
  const years = Array.from({ length: 7 }, (_, i) => 2026 + i);
  const thisYear = today.getFullYear() === a;
  return (
    <>
      <h1>Objectifs {a}</h1>
      <p className="mu">Votre vision, vos objectifs et vos stratégies. Un objectif chiffré, facultatif, est comparé à vos ventes réelles.</p>
      <label>Année</label>
      <select className="cur" value={a} onChange={(e) => setA(Number(e.target.value))}>
        {years.map((y) => <option key={y} value={y}>{y}</option>)}
      </select>
      <h2>Vision globale</h2>
      <Periode key={a + "-annee"} a={a} t="annee" p={0} titre={"Vision " + a} />
      <h2>Objectifs par trimestre</h2>
      {TRIMESTRES.map(([titre, sous], i) => (
        <Periode key={a + "-t" + i} a={a} t="trimestre" p={i + 1} titre={titre} sous={sous} now={thisYear && Math.floor(today.getMonth() / 3) === i} />
      ))}
      <h2>Objectifs et stratégies par mois</h2>
      {MOIS.map((m, i) => (
        <Periode key={a + "-m" + i} a={a} t="mois" p={i + 1} titre={m + " " + a} now={thisYear && today.getMonth() === i} />
      ))}
    </>
  );
}
