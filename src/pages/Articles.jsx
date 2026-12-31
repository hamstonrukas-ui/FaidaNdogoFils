import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store.jsx";
import { SearchBox } from "../components/Recherche.jsx";
import { CurSelect, Money } from "../components/ui.jsx";
import { convText, qf, toFcStr } from "../lib/format.js";
import { applyArticle, applyPrice, checkArticle, checkPrice } from "../lib/actions.js";
import { GROUPES, chercher, grouper } from "../lib/classement.js";

export default function Articles() {
  const { S, c, taux, mutate, notify } = useStore();
  const [f, setF] = useState({ n: "", u: "", pv: "" });
  const [cur, setCur] = useState("FC");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState(null); // { id, v } : prix en cours de modification
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  // le montant déjà tapé suit la devise choisie
  const changeCur = (next) => {
    setF((p) => ({ ...p, pv: convText(p.pv, cur, next, taux) }));
    setEdit((e) => (e ? { ...e, v: convText(e.v, cur, next, taux) } : e));
    setCur(next);
  };
  const submit = () => {
    const g = { ...f, pv: toFcStr(f.pv, cur, taux) };
    const e = checkArticle(S, g);
    if (e) return notify(e);
    mutate((n) => applyArticle(n, g));
    setF({ n: "", u: "", pv: "" });
  };
  const savePrice = () => {
    const v = toFcStr(edit.v, cur, taux);
    const e = checkPrice(v);
    if (e) return notify(e);
    mutate((n) => applyPrice(n, edit.id, v));
    setEdit(null);
  };

  const groupes = grouper(S, chercher(c.rows, q));
  const carte = (r, lib) => {
    return (
      <div className="card" key={r.a.id}>
        <div className="row"><b>{r.a.n}</b><span className={"mu " + (r.q <= 0 ? "z" : "")}>{qf(r.q)} {r.a.u} en stock</span></div>
        {edit?.id === r.a.id ? (
          <>
            <CurSelect cur={cur} setCur={changeCur} />
            <label>{lib} potentiel d’une unité ({cur})</label>
            <input type="number" inputMode="decimal" step="0.01" value={edit.v} onChange={(e) => setEdit({ id: edit.id, v: e.target.value })} placeholder="Laissez vide pour effacer le prix" />
            <button className="sm" onClick={savePrice}>Enregistrer</button>
            <button className="sm ghost" onClick={() => setEdit(null)}>Annuler</button>
          </>
        ) : (
          <>
            <div className="row" style={{ marginTop: 4 }}>
              <span className="mu">{lib} potentiel</span>
              {r.a.pv != null ? <b className="num"><Money v={r.a.pv} /></b> : <span className="mu">non défini</span>}
            </div>
            <button className="sm ghost" onClick={() => { setCur("FC"); setEdit({ id: r.a.id, v: r.a.pv != null ? String(r.a.pv) : "" }); }}>
              {r.a.pv != null ? "Modifier le prix" : "Définir le prix"}
            </button>
          </>
        )}
      </div>
    );
  };

  return (
    <>
      <h1>Articles</h1>
      <div className="card">
        <label>Nom de l’article</label>
        <input value={f.n} onChange={set("n")} placeholder="Ex. Riz 25 kg" />
        <label>Unité</label>
        <input list="unites" value={f.u} onChange={set("u")} placeholder="pièce, sac, carton, kg…" />
        <datalist id="unites">{["pièce", "sac", "carton", "kg", "litre", "paquet", "sachet"].map((u) => <option key={u} value={u} />)}</datalist>
        <CurSelect cur={cur} setCur={changeCur} />
        <label>Prix de gros potentiel ({cur}), facultatif</label>
        <input type="number" inputMode="decimal" step="0.01" value={f.pv} onChange={set("pv")} placeholder="Prix indicatif d’une unité" />
        <div className="mu" style={{ marginTop: 4 }}>C’est un prix indicatif. Le prix réel est saisi à chaque vente.</div>
        <button onClick={submit}>Créer l’article</button>
      </div>
      {c.rows.length === 0 && <p className="mu">Aucun article. Commencez par créer ceux que vous achetez et vous vendez.</p>}
      {c.rows.length > 0 && <SearchBox q={q} setQ={setQ} />}
      {GROUPES.map(([k, titre, lib]) => (
        <section key={k}>
          <h2>{titre} · {groupes[k].length}</h2>
          {k === "detail" && <p className="mu">Ils se créent dans la page <Link to="/detail">Détail</Link>, en ouvrant un article en gros.</p>}
          {groupes[k].length === 0 ? (k === "gros" ? <p className="mu">Aucun article en gros.</p> : null) : groupes[k].map((r) => carte(r, lib))}
        </section>
      ))}
    </>
  );
}
