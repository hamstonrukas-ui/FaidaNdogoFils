import { useState } from "react";
import { useStore } from "../store.jsx";
import { DelButton, NoDay, StaleBanner } from "../components/ui.jsx";
import { art } from "../lib/data.js";
import { hm, qf } from "../lib/format.js";
import { applyDetail, checkDetail } from "../lib/actions.js";

const EMPTY = { a: "", q: "", nom: "", q2: "", u: "" };

export default function Detail() {
  const { S, c, J, mutate, notify, del } = useStore();
  const [f, setF] = useState(EMPTY);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  if (!J) return <><h1>Détailler un article</h1><NoDay /></>;

  const av = c.rows.filter((r) => r.q > 0), ds = S.details.filter((d) => d.j === J.id);
  const submit = () => {
    const e = checkDetail(S, c, J, f);
    if (e) return notify(e);
    mutate((n) => applyDetail(n, J, f));
    setF(EMPTY);
  };
  return (
    <>
      <h1>Détailler un article</h1>
      <StaleBanner />
      <div className="card">
        <div className="mu">Vente en crochet : aucun argent n’entre. Le stock ouvert devient un nouvel article (par exemple un carton de spaghetti devient des sachets).</div>
        <label>Article à ouvrir</label>
        <select value={f.a} onChange={set("a")}>
          <option value="">Article en stock</option>
          {av.map((r) => <option key={r.a.id} value={r.a.id}>{r.a.n} (reste {qf(r.q)})</option>)}
        </select>
        <label>Quantité ouverte</label>
        <input type="number" inputMode="decimal" value={f.q} onChange={set("q")} />
        <label>Nouvel article obtenu</label>
        <input list="cibles" value={f.nom} onChange={set("nom")} placeholder="Ex. Sachet de spaghetti" />
        <datalist id="cibles">{S.articles.map((a) => <option key={a.id} value={a.n} />)}</datalist>
        <label>Quantité obtenue</label>
        <input type="number" inputMode="decimal" value={f.q2} onChange={set("q2")} />
        <label>Unité du nouvel article</label>
        <input value={f.u} onChange={set("u")} placeholder="sachet" />
        <button onClick={submit}>Détailler</button>
      </div>
      <h2>Détails de la journée</h2>
      {!ds.length && <p className="mu">Aucun détail pour l’instant.</p>}
      {ds.slice().reverse().map((d) => (
        <div className="card" key={d.id}>
          <div className="mu">{hm(d.d)}</div>
          <div>{art(S, d.a)?.n ?? "?"} × {qf(d.q)} → {art(S, d.to)?.n ?? "?"} × {qf(d.q2)}</div>
          <DelButton onConfirm={() => del("det", d.id)} />
        </div>
      ))}
    </>
  );
}
