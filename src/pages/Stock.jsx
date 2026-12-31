import { Fragment, useState } from "react";
import { useStore } from "../store.jsx";
import { SearchBox } from "../components/Recherche.jsx";
import { chercher } from "../lib/classement.js";
import { Kpi } from "../components/ui.jsx";
import { etagereOf, reserveOf } from "../lib/data.js";
import { fm, qf } from "../lib/format.js";

export default function Stock() {
  const { S, c } = useStore();
  const [q, setQ] = useState("");
  return (
    <>
      <h1>Stock</h1>
      <div className="grid"><Kpi big label="Valeur du stock" value={fm(c.sv)} /><Kpi label="Bénéfice total" value={fm(c.tp)} /><Kpi label="À encaisser" value={fm(c.dette)} /></div>
      {c.rows.length > 0 && <div style={{ marginTop: 12 }}><SearchBox q={q} setQ={setQ} /></div>}
      {!c.rows.length ? <p className="mu" style={{ marginTop: 12 }}>Aucun article.</p> : (
        <div className="card" style={{ marginTop: 12, overflowX: "auto" }}>
          <table>
            <thead><tr><th>Article</th><th>Quantité</th><th>Valeur</th><th>Bénéfice</th></tr></thead>
            <tbody>
              {chercher(c.rows, q).map((r) => (
                <Fragment key={r.a.id}>
                  <tr>
                    <td>{r.a.n}</td>
                    <td className={"num " + (r.q <= 0 ? "z" : "")}>{qf(r.q)} {r.a.u}{reserveOf(S, c, r.a.id) > 0 && <small className="mu" style={{ display: "block" }}>étagère {qf(etagereOf(S, c, r.a.id))} · réserve {qf(reserveOf(S, c, r.a.id))}</small>}</td>
                    <td className="num">{fm(r.val)}</td>
                    <td className={"num " + (r.p < 0 ? "z" : "")}>{fm(r.p)}</td>
                  </tr>
                  {r.lots.map((l) => <tr key={l.n}><td colSpan={4} className="mu" style={{ textAlign: "left" }}>Lot {l.n} · {l.lb} · reste {qf(l.left)} × {fm(l.u)}</td></tr>)}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
