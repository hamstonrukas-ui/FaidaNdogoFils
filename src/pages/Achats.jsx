import { useState } from "react";
import { useStore } from "../store.jsx";
import { DelButton, Kpi, NoDay, StaleBanner } from "../components/ui.jsx";
import { art } from "../lib/data.js";
import { dt, fm, qf } from "../lib/format.js";
import { applyOp, applyRecv, checkOp, checkRecv } from "../lib/actions.js";

export default function Achats() {
  const { S, c, J, mutate, notify, del } = useStore();
  const [f, setF] = useState({ src: "caisse", m: "", i: "" });
  const [recv, setRecv] = useState(null); // { id, lines: [{a,q,c}] }
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const setLine = (i, k, v) => setRecv((r) => ({ ...r, lines: r.lines.map((l, x) => (x === i ? { ...l, [k]: v } : l)) }));

  const submit = () => {
    const e = checkOp(c, J, f);
    if (e) return notify(e);
    mutate((n) => applyOp(n, J, f));
    setF({ src: "caisse", m: "", i: "" });
  };
  const finish = (o) => {
    const r = checkRecv(S, c, J, o, recv.lines);
    if (r.error) return notify(r.error);
    mutate((n) => applyRecv(n, o.id, r.lines));
    setRecv(null);
  };

  return (
    <>
      <h1>Achats</h1>
      <StaleBanner />
      <div className="grid"><Kpi label="Argent en caisse" value={fm(c.caisse)} /><Kpi label="En cours" value={fm(c.enc)} /></div>
      <div style={{ marginTop: 12 }}>
        {J ? (
          <div className="card">
            <label>Source de l’argent</label>
            <select value={f.src} onChange={set("src")}><option value="caisse">Caisse</option><option value="apport">Apport externe</option></select>
            <label>Montant ($)</label>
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
              <b className="num">{fm(done ? real : o.m)}</b>
              <span><span className={"badge " + (done ? "" : "gd")}>{o.status}</span> <span className="badge">{o.src === "apport" ? "Apport externe" : "Caisse"}</span></span>
            </div>
            <div className="mu">{dt(o.d)} · {o.i}</div>
            {done && o.lines.map((l, i) => <div className="row mu" key={i}><span>{art(S, l.a)?.n ?? "?"} × {qf(l.q)}</span><span className="num">{fm(l.c)}</span></div>)}
            {!done && J && recv?.id === o.id && (
              <div style={{ marginTop: 10, borderTop: "1px solid var(--bd)", paddingTop: 8 }}>
                <div className="mu">Articles reçus avec leur quantité et leur coût total</div>
                {!S.articles.length && <p className="mu">Créez d’abord vos articles dans la page Articles.</p>}
                {recv.lines.map((l, i) => (
                  <div className="line" style={{ marginTop: 6 }} key={i}>
                    <select value={l.a} onChange={(e) => setLine(i, "a", e.target.value)}>
                      <option value="">Article</option>
                      {S.articles.map((a) => <option key={a.id} value={a.id}>{a.n}</option>)}
                    </select>
                    <input type="number" inputMode="decimal" placeholder="Qté" value={l.q} onChange={(e) => setLine(i, "q", e.target.value)} />
                    <input type="number" inputMode="decimal" placeholder="Coût $" value={l.c} onChange={(e) => setLine(i, "c", e.target.value)} />
                  </div>
                ))}
                <button className="sm ghost" onClick={() => setRecv((r) => ({ ...r, lines: [...r.lines, { a: "", q: "", c: "" }] }))}>Ajouter une ligne</button>
                <button className="sm" onClick={() => finish(o)}>Valider la réception</button>
              </div>
            )}
            {!done && J && recv?.id !== o.id && (
              <>
                <button className="sm" onClick={() => setRecv({ id: o.id, lines: [{ a: "", q: "", c: String(o.m) }] })}>Marchandise arrivée</button>
                <DelButton onConfirm={() => del("op", o.id)} />
              </>
            )}
          </div>
        );
      })}
    </>
  );
}
