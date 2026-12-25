import { useStore } from "../store.jsx";
import { Kpi, Li, Money, NoDay } from "../components/ui.jsx";
import { art } from "../lib/data.js";
import { dt, fm, qf } from "../lib/format.js";
import { applyPay, checkPay } from "../lib/actions.js";

export default function Dettes() {
  const { S, c, J, mutate, notify } = useStore();
  const ds = S.ventes.filter((v) => v.mode === "dette");
  const open = ds.filter((v) => !v.paid).sort((x, y) => (x.e || "9").localeCompare(y.e || "9"));
  const paid = ds.filter((v) => v.paid);
  const t = new Date().setHours(23, 59, 59, 999);
  const pay = (id) => {
    const e = checkPay(J);
    if (e) return notify(e);
    mutate((n) => applyPay(n, id));
  };
  return (
    <>
      <h1>Dettes</h1>
      <div className="grid"><Kpi big label="À encaisser" amount={c.dette} /></div>
      {open.length > 0 && !J && <div style={{ marginTop: 12 }}><NoDay /></div>}
      {!open.length && <p className="mu" style={{ marginTop: 12 }}>Aucune dette en cours.</p>}
      {open.map((v) => {
        const late = v.e && new Date(v.e).getTime() <= t;
        return (
          <div className="card" style={{ marginTop: 10 }} key={v.id}>
            <div className="row"><b>{v.client}</b><b className="num"><Money v={v.q * v.p} /></b></div>
            <div className="mu">{art(S, v.a)?.n ?? "?"} × {qf(v.q)} · vendu le {dt(v.dt || v.d)}</div>
            {v.e && <div><span className={"badge " + (late ? "gd" : "")}>{late ? "À réclamer · " : "Rappel · "}{dt(v.e)}</span></div>}
            {J && <button className="sm" onClick={() => pay(v.id)}>Argent reçu</button>}
          </div>
        );
      })}
      {paid.length > 0 && (
        <>
          <h2>Dettes payées</h2>
          {paid.slice().reverse().map((v) => <Li key={v.id} a={v.client} amount={v.q * v.p} />)}
        </>
      )}
    </>
  );
}
