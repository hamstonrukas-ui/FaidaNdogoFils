import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store.jsx";
import { CurSelect, DelButton, Kpi, Money, NoDay, StaleBanner } from "../components/ui.jsx";
import { art, dayStats } from "../lib/data.js";
import { fm, hm, qf, toFcStr } from "../lib/format.js";
import { applyVente, checkVente } from "../lib/actions.js";

const EMPTY = { a: "", q: "", p: "", mode: "cash", client: "", e: "" };

export default function Ventes() {
  const { S, c, J, taux, mutate, notify, del } = useStore();
  const [f, setF] = useState(EMPTY);
  const [cur, setCur] = useState("FC");
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  if (!J) return <><h1>Ventes</h1><NoDay /><p className="mu"><Link to="/journees">Voir les journées précédentes</Link></p></>;

  const av = c.rows.filter((r) => r.q > 0), s = dayStats(S, J, c);
  const submit = () => {
    const g = { ...f, p: toFcStr(f.p, cur, taux) };
    const e = checkVente(c, J, g);
    if (e) return notify(e);
    mutate((n) => applyVente(n, J, g));
    setF(EMPTY);
  };
  return (
    <>
      <h1>Ventes</h1>
      <StaleBanner />
      <div className="card">
        <label>Article</label>
        <select value={f.a} onChange={set("a")}>
          <option value="">Article en stock</option>
          {av.map((r) => <option key={r.a.id} value={r.a.id}>{r.a.n} (reste {qf(r.q)})</option>)}
        </select>
        <label>Quantité</label>
        <input type="number" inputMode="decimal" value={f.q} onChange={set("q")} />
        <CurSelect cur={cur} setCur={setCur} />
        <label>Prix de vente unitaire ({cur})</label>
        <input type="number" inputMode="decimal" step="0.01" value={f.p} onChange={set("p")} />
        <label>Paiement</label>
        <select value={f.mode} onChange={set("mode")}><option value="cash">Payé en caisse</option><option value="dette">Dette, à encaisser plus tard</option></select>
        {f.mode === "dette" && (
          <>
            <label>Client</label>
            <input value={f.client} onChange={set("client")} />
            <label>Date de rappel</label>
            <input type="date" value={f.e} onChange={set("e")} />
          </>
        )}
        <button onClick={submit}>Enregistrer la vente</button>
      </div>
      {!av.length && <p className="mu">Rien à vendre pour le moment : il faut d’abord réceptionner une marchandise (page Achats).</p>}
      <h2>Ventes de la journée</h2>
      <div className="grid"><Kpi label="Total" amount={s.tot} /><Kpi label="Bénéfice" amount={s.ben} /></div>
      {!s.vs.length && <p className="mu" style={{ marginTop: 12 }}>Aucune vente pour l’instant.</p>}
      <div style={{ marginTop: 12 }}>
        {s.vs.slice().reverse().map((v) => {
          const r = v.q * v.p, pf = r - (c.cost[v.id] || 0), open = v.mode === "dette" && !v.paid;
          const mode = v.mode === "dette" ? (v.paid ? "Dette payée" : "Dette") : v.mode === "perte" ? "Perte" : "Comptant";
          return (
            <div className="card" key={v.id}>
              <div className="row"><b className="num"><Money v={r} /></b><span className={"badge " + (open ? "gd" : "")}>{mode}</span></div>
              <div className="mu">{hm(v.d)} · {art(S, v.a)?.n ?? "?"} × {qf(v.q)} à {fm(v.p)}{v.client ? " · " + v.client : ""}</div>
              <div className={"mu num " + (pf < 0 ? "z" : "")}>Bénéfice : {fm(pf)}</div>
              <DelButton onConfirm={() => del("vente", v.id)} />
            </div>
          );
        })}
      </div>
    </>
  );
}
