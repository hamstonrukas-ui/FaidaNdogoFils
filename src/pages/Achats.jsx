import { useState } from "react";
import { useStore } from "../store.jsx";
import { CurSelect, DelButton, Kpi, Money, NoDay, StaleBanner } from "../components/ui.jsx";
import { art } from "../lib/data.js";
import { dt, fm, qf, toFcStr } from "../lib/format.js";
import { applyOp, applyRecv, applyReopen, checkOp, checkRecv, checkReopen } from "../lib/actions.js";

// Réception de la marchandise : on saisit le prix d'UNE unité (ou le total de la ligne) ; le total est calculé et affiché
function RecvForm({ o, init, onSubmit, onCancel }) {
  const { S, taux } = useStore();
  const [mode, setMode] = useState(init.mode);
  const [cur, setCur] = useState("FC");
  const [lines, setLines] = useState(init.lines);
  const setLine = (i, k, v) => setLines((ls) => ls.map((l, x) => (x === i ? { ...l, [k]: v } : l)));
  const price = (l) => parseFloat(toFcStr(l.c, cur, taux));
  const total = (l) => (mode === "unit" ? parseFloat(l.q) * price(l) : price(l));
  const sum = lines.reduce((a, l) => a + (total(l) || 0), 0);
  const submit = () => onSubmit(lines.map((l) => ({ a: l.a, q: l.q, c: l.c === "" ? "" : String(total(l)) })));
  return (
    <div style={{ marginTop: 10, borderTop: "1px solid var(--bd)", paddingTop: 8 }}>
      <div className="mu">Articles reçus : choisissez l’article, la quantité et le prix.</div>
      {!S.articles.length && <p className="mu">Créez d’abord vos articles dans la page Articles.</p>}
      <label>Le prix que vous saisissez est…</label>
      <select value={mode} onChange={(e) => setMode(e.target.value)}>
        <option value="unit">le prix d’une seule unité</option>
        <option value="total">le prix total de la ligne</option>
      </select>
      <CurSelect cur={cur} setCur={setCur} />
      {lines.map((l, i) => {
        const t = total(l);
        return (
          <div style={{ marginTop: 10 }} key={i}>
            <div className="line">
              <select value={l.a} onChange={(e) => setLine(i, "a", e.target.value)}>
                <option value="">Article</option>
                {S.articles.map((a) => <option key={a.id} value={a.id}>{a.n}</option>)}
              </select>
              <input type="number" inputMode="decimal" placeholder="Qté" value={l.q} onChange={(e) => setLine(i, "q", e.target.value)} />
              <input type="number" inputMode="decimal" placeholder={mode === "unit" ? "Prix unité" : "Prix total"} value={l.c} onChange={(e) => setLine(i, "c", e.target.value)} />
            </div>
            {t > 0 && <div className="mu">{mode === "unit" ? `${qf(parseFloat(l.q))} × ${fm(price(l))} = ` : "Total de la ligne : "}<b>{fm(t)}</b></div>}
          </div>
        );
      })}
      <div className="row li" style={{ marginTop: 10 }}><b>Total des articles</b><b className="num"><Money v={sum} /></b></div>
      {o.src === "caisse" && sum > 0 && (
        <div className="mu">
          {sum < o.m ? `Montant prévu : ${fm(o.m)}. La différence (${fm(o.m - sum)}) reste dans la caisse.`
            : sum > o.m ? `Montant prévu : ${fm(o.m)}. Le total le dépasse de ${fm(sum - o.m)} : cette somme est prise sur la caisse.`
            : "Le total correspond au montant prévu."}
        </div>
      )}
      <button className="sm ghost" onClick={() => setLines((ls) => [...ls, { a: "", q: "", c: "" }])}>Ajouter une ligne</button>
      <button className="sm" onClick={submit}>Valider la réception</button>
      <button className="sm ghost" onClick={onCancel}>Annuler</button>
    </div>
  );
}

export default function Achats() {
  const { S, c, J, taux, mutate, notify, del } = useStore();
  const [f, setF] = useState({ src: "caisse", m: "", i: "" });
  const [cur, setCur] = useState("FC");
  const [recv, setRecv] = useState(null); // { id, init: { mode, lines } }
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const linesOf = (o) => o.lines.map((l) => ({ a: l.a, q: String(l.q), c: String(l.c) }));

  const submit = () => {
    const g = { ...f, m: toFcStr(f.m, cur, taux) };
    const e = checkOp(c, J, g);
    if (e) return notify(e);
    mutate((n) => applyOp(n, J, g));
    setF({ src: "caisse", m: "", i: "" });
  };
  const open = (o) => setRecv({ id: o.id, init: o.lines.length ? { mode: "total", lines: linesOf(o) } : { mode: "unit", lines: [{ a: "", q: "", c: "" }] } });
  const reopen = (o) => {
    const e = checkReopen(J, o);
    if (e) return notify(e);
    mutate((n) => applyReopen(n, o.id));
    setRecv({ id: o.id, init: { mode: "total", lines: linesOf(o) } }); // les chiffres sont repris tels qu'enregistrés
  };
  const finish = (o, lines) => {
    const r = checkRecv(S, c, J, o, lines);
    if (r.error) return notify(r.error);
    mutate((n) => applyRecv(n, o.id, r.lines));
    setRecv(null);
  };

  return (
    <>
      <h1>Achats</h1>
      <StaleBanner />
      <div className="grid"><Kpi label="Argent en caisse" amount={c.caisse} /><Kpi label="En cours" amount={c.enc} /></div>
      <div style={{ marginTop: 12 }}>
        {J ? (
          <div className="card">
            <label>Source de l’argent</label>
            <select value={f.src} onChange={set("src")}><option value="caisse">Caisse</option><option value="apport">Apport externe</option></select>
            <CurSelect cur={cur} setCur={setCur} />
            <label>Montant ({cur})</label>
            <input type="number" inputMode="decimal" step="0.01" value={f.m} onChange={set("m")} />
            <label>Informations</label>
            <input value={f.i} onChange={set("i")} placeholder="Fournisseur, apporteur, commande…" />
            <button onClick={submit}>Créer l’opération</button>
          </div>
        ) : <NoDay />}
      </div>
      <h2>Opérations</h2>
      {!S.ops.length && <p className="mu">Aucune opération. Un achat payé par la caisse sort immédiatement de l’argent disponible.</p>}
      {S.ops.slice().reverse().map((o) => {
        const done = o.status === "terminée", real = o.lines.reduce((a, l) => a + l.c, 0);
        return (
          <div className="card" key={o.id}>
            <div className="row">
              <b className="num"><Money v={done ? real : o.m} /></b>
              <span><span className={"badge " + (done ? "" : "gd")}>{o.status}</span> <span className="badge">{o.src === "apport" ? "Apport externe" : "Caisse"}</span></span>
            </div>
            <div className="mu">{dt(o.d)} · {o.i}</div>
            {done && o.lines.map((l, i) => (
              <div className="row mu" key={i}>
                <span>{art(S, l.a)?.n ?? "?"} × {qf(l.q)} · {fm(l.c / l.q)} l’unité</span>
                <span className="num">{fm(l.c)}</span>
              </div>
            ))}
            {done && J && o.j === J.id && <button className="sm ghost" onClick={() => reopen(o)}>Corriger la réception</button>}
            {!done && J && recv?.id === o.id && <RecvForm key={o.id} o={o} init={recv.init} onSubmit={(lines) => finish(o, lines)} onCancel={() => setRecv(null)} />}
            {!done && J && recv?.id !== o.id && (
              <>
                <button className="sm" onClick={() => open(o)}>Marchandise arrivée</button>
                <DelButton onConfirm={() => del("op", o.id)} />
              </>
            )}
          </div>
        );
      })}
    </>
  );
}
