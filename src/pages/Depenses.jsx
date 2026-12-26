import { useState } from "react";
import { useStore } from "../store.jsx";
import { CurSelect, DelButton, Kpi, Money, NoDay, StaleBanner } from "../components/ui.jsx";
import { dayStats, tiroirJour } from "../lib/data.js";
import { fm, hm, toFcStr } from "../lib/format.js";
import { CATEGORIES, applyDepense, checkDepense } from "../lib/actions.js";

export default function Depenses() {
  const { S, c, J, taux, mutate, notify, del } = useStore();
  const drawer = !!J && J.fo != null;
  const [f, setF] = useState({ cat: "", i: "", m: "", src: "" });
  const [cur, setCur] = useState("FC");
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  if (!J) return <><h1>Dépenses</h1><NoDay text="Commencez la journée pour enregistrer une dépense." /></>;

  const src = f.src || (drawer ? "tiroir" : "caisse"); // par défaut : l'argent du tiroir
  const s = dayStats(S, J, c);
  const submit = () => {
    const g = { ...f, src, m: toFcStr(f.m, cur, taux) };
    const e = checkDepense(S, c, J, g);
    if (e) return notify(e);
    mutate((n) => applyDepense(n, J, g));
    setF({ cat: "", i: "", m: "", src: "" });
    notify("Dépense enregistrée.", "ok");
  };
  return (
    <>
      <h1>Dépenses</h1>
      <StaleBanner />
      <div className="grid">
        <Kpi label="Argent en caisse" amount={c.caisse} />
        {drawer && <Kpi label="Argent du tiroir" amount={tiroirJour(S, J)} />}
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <div className="mu">Une sortie d’argent qui n’est pas un achat de marchandise : transport, salaire, loyer…</div>
        <label>Motif</label>
        <select value={f.cat} onChange={set("cat")}>
          <option value="">Choisir le motif</option>
          {CATEGORIES.map((x) => <option key={x} value={x}>{x}</option>)}
        </select>
        <label>Précision, facultatif</label>
        <input value={f.i} onChange={set("i")} placeholder="Ex. transport de la nouvelle marchandise" />
        <label>Argent pris dans…</label>
        <select value={src} onChange={set("src")}>
          {drawer && <option value="tiroir">le tiroir du jour</option>}
          <option value="caisse">la caisse</option>
        </select>
        <CurSelect cur={cur} setCur={setCur} />
        <label>Montant ({cur})</label>
        <input type="number" inputMode="decimal" step="0.01" value={f.m} onChange={set("m")} />
        <button onClick={submit}>Enregistrer la dépense</button>
      </div>
      <h2>Dépenses de la journée</h2>
      <div className="grid"><Kpi label="Total" amount={s.dep} /></div>
      {!s.deps.length && <p className="mu" style={{ marginTop: 12 }}>Aucune dépense pour l’instant.</p>}
      <div style={{ marginTop: 12 }}>
        {s.deps.slice().reverse().map((x) => (
          <div className="card" key={x.id}>
            <div className="row"><b className="num"><Money v={x.m} /></b><span className="badge">{x.src === "tiroir" ? "Tiroir" : "Caisse"}</span></div>
            <div className="mu">{hm(x.d)} · {x.cat}{x.i ? " · " + x.i : ""}</div>
            <DelButton onConfirm={() => del("dep", x.id)} />
          </div>
        ))}
      </div>
    </>
  );
}
