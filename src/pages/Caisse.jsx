import { useState } from "react";
import { useStore } from "../store.jsx";
import { DelButton, Kpi, NoDay } from "../components/ui.jsx";
import { canDel } from "../lib/data.js";
import { dt, fm, hm } from "../lib/format.js";
import { applyCa, checkCa } from "../lib/actions.js";

export default function Caisse() {
  const { S, c, J, mutate, notify, del } = useStore();
  const [f, setF] = useState({ m: "", i: "" });
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const submit = () => {
    const e = checkCa(J, f);
    if (e) return notify(e);
    mutate((n) => applyCa(n, J, f));
    setF({ m: "", i: "" });
  };
  return (
    <>
      <h1>Caisse</h1>
      <div className="grid"><Kpi big label="Argent en caisse" value={fm(c.caisse)} /></div>
      <div style={{ marginTop: 12 }}>
        {J ? (
          <div className="card">
            <label>Chiffre d’affaires à ajouter ($)</label>
            <input type="number" inputMode="decimal" step="0.01" value={f.m} onChange={set("m")} />
            <label>Informations</label>
            <input value={f.i} onChange={set("i")} placeholder="Origine, remarque…" />
            <button onClick={submit}>Ajouter en caisse</button>
          </div>
        ) : <NoDay />}
      </div>
      <h2>Mouvements</h2>
      {!S.ca.length && <p className="mu">Aucun mouvement. Ajoutez l’argent de départ pour pouvoir faire des achats.</p>}
      {S.ca.slice().reverse().map((x) => (
        <div className="card" key={x.id}>
          <div className="row"><b className="num">{(x.m < 0 ? "− " : "+ ") + fm(Math.abs(x.m))}</b><span className="mu">{dt(x.d)} · {hm(x.d)}</span></div>
          <div className="mu">{x.i}{x.adj && <> <span className="badge">ajustement</span></>}</div>
          {canDel(J, x) && !x.adj && <DelButton onConfirm={() => del("ca", x.id)} />}
        </div>
      ))}
    </>
  );
}
