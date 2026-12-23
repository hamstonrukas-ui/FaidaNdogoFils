import { useState } from "react";
import { useStore } from "../store.jsx";
import { Li } from "../components/ui.jsx";
import { qf } from "../lib/format.js";
import { applyArticle, checkArticle } from "../lib/actions.js";

export default function Articles() {
  const { S, c, mutate, notify } = useStore();
  const [f, setF] = useState({ n: "", u: "" });
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const submit = () => {
    const e = checkArticle(S, f);
    if (e) return notify(e);
    mutate((n) => applyArticle(n, f));
    setF({ n: "", u: "" });
  };
  return (
    <>
      <h1>Articles</h1>
      <div className="card">
        <label>Nom de l’article</label>
        <input value={f.n} onChange={set("n")} placeholder="Ex. Riz 25 kg" />
        <label>Unité</label>
        <input list="unites" value={f.u} onChange={set("u")} placeholder="pièce, sac, carton, kg…" />
        <datalist id="unites">{["pièce", "sac", "carton", "kg", "litre", "paquet"].map((u) => <option key={u} value={u} />)}</datalist>
        <button onClick={submit}>Créer l’article</button>
      </div>
      {c.rows.length === 0
        ? <p className="mu">Aucun article. Commencez par créer ceux que vous achetez et vendez.</p>
        : <div className="card">{c.rows.map((r) => <Li key={r.a.id} a={r.a.n} b={`${qf(r.q)} ${r.a.u}`} />)}</div>}
    </>
  );
}
