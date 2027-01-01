import { useState } from "react";
import { useStore } from "../store.jsx";
import { ArticleSelect, SearchBox } from "../components/Recherche.jsx";
import { chercher } from "../lib/classement.js";
import { DelButton, NoDay, StaleBanner } from "../components/ui.jsx";
import { art, etagereOf, reserveOf } from "../lib/data.js";
import { hm, qf } from "../lib/format.js";
import { applyDetail, applySortie, checkDetail, checkSortie } from "../lib/actions.js";

const EMPTY = { a: "", q: "", nom: "", q2: "", u: "", et: "" };

export default function Detail() {
  const { S, c, J, mutate, notify, del } = useStore();
  const [f, setF] = useState(EMPTY);
  const [rech, setRech] = useState("");
  const [sorties, setSorties] = useState({}); // quantités saisies pour recharger l'étagère
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const [modifier, setModifier] = useState(false); // afficher les champs même si le détail est déjà connu
  // Dernier détail de cet article : il donne le nom du détail et la quantité contenue dans une unité
  const connuDe = (id) => {
    const d = S.details.filter((x) => x.a === id).sort((x, y) => x.d - y.d).slice(-1)[0];
    const t = d && art(S, d.to);
    return t ? { nom: t.n, u: t.u, par: d.q2 / d.q } : null;
  };
  const total = (q, par) => (parseFloat(q) > 0 ? String(Math.round(parseFloat(q) * par * 1000) / 1000) : "");
  const choisir = (id) => {
    const k = connuDe(id);
    setModifier(false);
    setF(k ? { ...EMPTY, a: id, q: "1", nom: k.nom, u: k.u, q2: total("1", k.par) } : { ...EMPTY, a: id });
  };
  if (!J) return <><h1>Détailler un article</h1><NoDay /></>;

  const res = c.rows.filter((r) => reserveOf(S, c, r.a.id) > 0);
  const moves = (S.reserves || []).filter((x) => x.j === J.id && x.q < 0);
  // Quantité proposée : la même que la première mise sur l'étagère (ex. 5)
  const proposee = (id) => {
    const m = (S.reserves || []).filter((x) => x.a === id);
    const last = m.filter((x) => x.q < 0).slice(-1)[0];
    const det = S.details.filter((d) => d.to === id).slice(-1)[0];
    const debut = det ? det.q2 - m.filter((x) => x.det === det.id).reduce((t, x) => t + x.q, 0) : 0;
    const q = last ? -last.q : debut;
    return q > 0 ? String(Math.min(q, reserveOf(S, c, id))) : "";
  };
  const sortir = (id) => {
    const q = sorties[id] ?? proposee(id);
    const e = checkSortie(S, c, J, id, q);
    if (e) return notify(e);
    mutate((n) => applySortie(n, J, id, q));
    setSorties((p) => { const n = { ...p }; delete n[id]; return n; });
  };
  const connu = !modifier && f.a ? connuDe(f.a) : null;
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
        <ArticleSelect value={f.a} onPick={choisir} items={av.map((r) => ({ a: r.a, info: `reste ${qf(r.q)}` }))} />
        {connu ? (
          <>
            <label>Nombre à ouvrir</label>
            <input type="number" inputMode="decimal" value={f.q} onChange={(e) => { const q = e.target.value; setF((p) => ({ ...p, q, q2: total(q, connu.par) })); }} />
            <div className="msg ok" style={{ marginTop: 10 }}>Vous obtenez <b>{f.q2 || 0} × {connu.nom}</b> ({qf(connu.par)} par unité ouverte).</div>
            <button type="button" className="link" onClick={() => setModifier(true)}>La quantité ou le nom est différent ?</button>
          </>
        ) : (
          <>
        <label>Quantité ouverte</label>
        <input type="number" inputMode="decimal" value={f.q} onChange={set("q")} />
        <label>Nouvel article obtenu</label>
        <input list="cibles" value={f.nom} onChange={set("nom")} placeholder="Ex. Sachet de spaghetti" />
        <datalist id="cibles">{S.articles.map((a) => <option key={a.id} value={a.n} />)}</datalist>
        <label>Quantité obtenue</label>
        <input type="number" inputMode="decimal" value={f.q2} onChange={set("q2")} />
        <label>Unité du nouvel article</label>
        <input value={f.u} onChange={set("u")} placeholder="sachet" />
          </>
        )}
        <label>À mettre sur l’étagère maintenant</label>
        <input type="number" inputMode="decimal" value={f.et} onChange={set("et")} placeholder="Vide = tout" />
        {parseFloat(f.q2) > 0 && f.et !== "" && parseFloat(f.et) >= 0 && parseFloat(f.et) <= parseFloat(f.q2) && <div className="mu">Étagère : {qf(parseFloat(f.et))} · Stock détails : {qf(parseFloat(f.q2) - parseFloat(f.et))}</div>}
        <button onClick={submit}>Détailler</button>
      </div>
      <h2>Stock détails (réserve)</h2>
      {!res.length && <p className="mu">La réserve est vide.</p>}
      {res.length > 0 && <SearchBox q={rech} setQ={setRech} />}
      {chercher(res, rech).map(({ a }) => {
        const et = etagereOf(S, c, a.id);
        return (
          <div className={"card" + (et <= 0 ? " warn" : "")} key={a.id}>
            <b>{a.n}</b>
            <div className="mu">Étagère : {qf(et)} · Réserve : {qf(reserveOf(S, c, a.id))} {a.u}</div>
            {et <= 0 && <div className="z">Étagère vide : à recharger.</div>}
            <label>Quantité à sortir</label>
            <input type="number" inputMode="decimal" value={sorties[a.id] ?? proposee(a.id)} onChange={(e) => { const v = e.target.value; setSorties((p) => ({ ...p, [a.id]: v })); }} />
            <button onClick={() => sortir(a.id)}>Mettre sur l’étagère</button>
          </div>
        );
      })}
      {moves.length > 0 && <h2>Sorties de réserve du jour</h2>}
      {moves.slice().reverse().map((m) => (
        <div className="card" key={m.id}>
          <div>{hm(m.d)} · {art(S, m.a)?.n ?? "?"} × {qf(-m.q)}</div>
          <DelButton onConfirm={() => del("res", m.id)} />
        </div>
      ))}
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
