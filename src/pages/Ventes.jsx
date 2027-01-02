import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store.jsx";
import { ArticleSelect } from "../components/Recherche.jsx";
import { CurSelect, DelButton, Kpi, Money, NoDay, StaleBanner } from "../components/ui.jsx";
import { art, calc, dayStats, etagereOf, reserveOf } from "../lib/data.js";
import { convText, fm, hm, qf, toFcStr, usdText } from "../lib/format.js";
import { applyVente, checkVente } from "../lib/actions.js";

const EMPTY = { a: "", q: "", p: "", pAuto: false, mode: "cash", client: "", e: "" };

export default function Ventes() {
  const { S, c, J, taux, user, mutate, notify, setMsg, del } = useStore();
  const [f, setF] = useState(EMPTY);
  const [cur, setCur] = useState("FC");
  const [groupe, setGroupe] = useState(false); // false = vente simple (par défaut)
  const clePanier = "gm:panier:" + user.id;
  // Le panier est gardé sur le téléphone : une coupure ne l'efface pas
  const [panier, setPanier] = useState(() => { try { return JSON.parse(localStorage.getItem(clePanier)) || []; } catch { return []; } });
  useEffect(() => { try { localStorage.setItem(clePanier, JSON.stringify(panier)); } catch { /* ignoré */ } }, [panier, clePanier]);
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

  // Applique les articles du panier à une copie : le stock proposé tient compte de ce qui est déjà choisi
  const avecPanier = (paiement) => {
    const n = structuredClone(S);
    for (const l of panier) {
      const v = { ...l, ...paiement };
      const e = checkVente(n, calc(n), J, v);
      if (e) return { e: `${art(n, l.a)?.n ?? "?"} : ${e}` };
      applyVente(n, J, v);
    }
    return { n };
  };
  const totalPanier = panier.reduce((a, l) => a + parseFloat(l.q) * parseFloat(l.p), 0);
  const ajouter = (g) => {
    const sim = avecPanier({ mode: "cash", client: "" });
    if (sim.e) return notify(sim.e);
    const e = checkVente(sim.n, calc(sim.n), J, { ...g, mode: "cash" });
    if (e) return notify(e);
    setPanier((x) => [...x, { a: g.a, q: g.q, p: g.p }]);
    setF((x) => ({ ...EMPTY, mode: x.mode, client: x.client, e: x.e }));
    setDemi(false);
    setMsg(null);
  };
  const valider = () => {
    const paiement = { mode: f.mode, client: f.client, e: f.e };
    const sim = avecPanier(paiement);
    if (sim.e) return notify(sim.e);
    mutate((n) => panier.forEach((l) => applyVente(n, J, { ...l, ...paiement })));
    notify(`Vente enregistrée : ${panier.length} article(s), total ${fm(totalPanier)}.`, "ok");
    setPanier([]);
    setF(EMPTY);
  };
  const av = c.rows.filter((r) => r.q > 0), s = dayStats(S, J, c), sel = f.a ? art(S, f.a) : null;
  const submit = () => {
    const g = { ...f, p: toFcStr(f.p, cur, taux) };
    if (demi) {
      if (g.q !== "") g.q = String(parseFloat(g.q) / 2);
      if (g.p !== "") g.p = String(parseFloat(g.p) * 2);
    }
    if (groupe) return ajouter(g);
    const e = checkVente(S, c, J, g);
    if (e) return notify(e);
    mutate((n) => applyVente(n, J, g));
    setF(EMPTY);
    setDemi(false);
  };
  const paiement = (
    <>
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
    </>
  );
  return (
    <>
      <h1>Ventes</h1>
      <StaleBanner />
      <div className="row" style={{ marginBottom: 12, justifyContent: "flex-start", gap: 8 }}>
        <button type="button" className={"sm" + (groupe ? " ghost" : "")} style={{ margin: 0 }} onClick={() => setGroupe(false)}>Vente simple</button>
        <button type="button" className={"sm" + (groupe ? "" : " ghost")} style={{ margin: 0 }} onClick={() => setGroupe(true)}>Vente groupée{panier.length > 0 ? ` (${panier.length})` : ""}</button>
      </div>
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
        {!groupe && paiement}
        <button onClick={submit}>{groupe ? "Ajouter au panier" : "Enregistrer la vente"}</button>
      </div>
      {groupe && (
        <div className="card open">
          <b>Panier du client</b>
          {!panier.length && <p className="mu">Ajoutez les articles un par un.</p>}
          {panier.map((l, i) => (
            <div className="row li" key={i}>
              <span>{art(S, l.a)?.n ?? "?"}<span className="mu" style={{ display: "block" }}>{qf(parseFloat(l.q))} × {fm(parseFloat(l.p))}</span></span>
              <span><b className="num">{fm(parseFloat(l.q) * parseFloat(l.p))}</b> <button type="button" className="sm warn" style={{ marginTop: 0 }} onClick={() => setPanier((x) => x.filter((_, k) => k !== i))}>Retirer</button></span>
            </div>
          ))}
          {panier.length > 0 && (
            <>
              <div className="row li"><b>TOTAL À PAYER</b><b className="num" style={{ fontSize: 22 }}><Money v={totalPanier} /></b></div>
              {paiement}
              <button onClick={valider}>Valider la vente</button>
            </>
          )}
        </div>
      )}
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
