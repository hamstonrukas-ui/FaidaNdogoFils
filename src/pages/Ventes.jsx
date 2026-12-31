import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store.jsx";
import { ArticleSelect } from "../components/Recherche.jsx";
import { CurSelect, DelButton, Kpi, Money, NoDay, StaleBanner } from "../components/ui.jsx";
import { art, dayStats, etagereOf, reserveOf } from "../lib/data.js";
import { convText, fm, hm, qf, toFcStr, usdText } from "../lib/format.js";
import { applyVente, checkVente } from "../lib/actions.js";

const EMPTY = { a: "", q: "", p: "", pAuto: false, mode: "cash", client: "", e: "" };

export default function Ventes() {
  const { S, c, J, taux, mutate, notify, del } = useStore();
  const [f, setF] = useState(EMPTY);
  const [cur, setCur] = useState("FC");
  const [demi, setDemi] = useState(false); // vente par moitié (ex. ½ carton)
  // Le prix affiché suit le choix : prix d'une unité entière ou d'une moitié
  const changeDemi = (v) => {
    if (v === demi) return;
    setF((p) => ({ ...p, p: p.p === "" ? "" : String(Math.round(parseFloat(p.p) * (v ? 0.5 : 2) * 100) / 100) }));
    setDemi(v);
  };
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  // Choisir un article propose son prix potentiel ; le prix réel de la vente reste modifiable
  const pickArticle = (e) => {
    const id = e.target.value, a = art(S, id);
    setF((p) => ({ ...p, a: id, ...(a?.pv != null ? { p: convText(String(a.pv * (demi ? 0.5 : 1)), "FC", cur, taux), pAuto: true } : p.pAuto ? { p: "", pAuto: false } : {}) }));
  };
  const changeCur = (next) => { setF((p) => ({ ...p, p: convText(p.p, cur, next, taux) })); setCur(next); };
  if (!J) return <><h1>Ventes</h1><NoDay /><p className="mu"><Link to="/journees">Voir les journées précédentes</Link></p></>;

  const av = c.rows.filter((r) => r.q > 0), s = dayStats(S, J, c), sel = f.a ? art(S, f.a) : null;
  const submit = () => {
    const g = { ...f, p: toFcStr(f.p, cur, taux) };
    if (demi) {
      if (g.q !== "") g.q = String(parseFloat(g.q) / 2);
      if (g.p !== "") g.p = String(parseFloat(g.p) * 2);
    }
    const e = checkVente(S, c, J, g);
    if (e) return notify(e);
    mutate((n) => applyVente(n, J, g));
    setF(EMPTY);
    setDemi(false);
  };
  return (
    <>
      <h1>Ventes</h1>
      <StaleBanner />
      <div className="card">
        <label>Article</label>
        <ArticleSelect value={f.a} onPick={(id) => pickArticle({ target: { value: id } })}
          items={av.map((r) => ({ a: r.a, info: reserveOf(S, c, r.a.id) > 0 ? `étagère ${qf(etagereOf(S, c, r.a.id))}, réserve ${qf(reserveOf(S, c, r.a.id))}` : `reste ${qf(r.q)}` }))} />
        <label>Vendu en</label>
        <select value={demi ? "demi" : "entier"} onChange={(e) => changeDemi(e.target.value === "demi")}>
          <option value="entier">{sel ? `Entier (${sel.u})` : "Entier"}</option>
          <option value="demi">{sel ? `Moitié (½ ${sel.u})` : "Moitié (½)"}</option>
        </select>
        <label>{demi ? "Nombre de moitiés (1 = ½, 3 = 1 et ½)" : "Quantité"}</label>
        <input type="number" inputMode="decimal" value={f.q} onChange={set("q")} />
        <CurSelect cur={cur} setCur={changeCur} />
        <label>{demi ? "Prix d’une moitié" : "Prix de vente unitaire"} ({cur})</label>
        <input type="number" inputMode="decimal" step="0.01" value={f.p} onChange={(e) => { const x = e.target.value; setF((p) => ({ ...p, p: x, pAuto: false })); }} />
        {sel && (sel.pv != null
          ? <div className="mu" style={{ marginTop: 4 }}>Prix potentiel : {fm(sel.pv)}{taux > 0 ? ` (${usdText(sel.pv, taux)})` : ""}. Saisissez le prix réel de cette vente.</div>
          : <div className="mu" style={{ marginTop: 4 }}>Pas de prix potentiel pour cet article (à définir dans Articles). Saisissez le prix réel de cette vente.</div>)}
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
