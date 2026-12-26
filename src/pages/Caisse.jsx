import { useState } from "react";
import { useStore } from "../store.jsx";
import { CurSelect, DelButton, Kpi, Li, Money, NoDay } from "../components/ui.jsx";
import { canDel, tiroirJour } from "../lib/data.js";
import { dt, fm, hm, toFcStr } from "../lib/format.js";
import { applyCa, checkCa } from "../lib/actions.js";

export default function Caisse() {
  const { S, c, J, taux, mutate, notify, del } = useStore();
  const [f, setF] = useState({ m: "", i: "" });
  const [cur, setCur] = useState("FC");
  // Mouvements de la caisse : saisies + fond de change pris à l'ouverture + argent du tiroir retourné à la clôture
  const mouvements = [...S.ca, ...(S.depenses || []).filter((x) => x.src === "caisse").map((x) => ({ id: "d" + x.id, m: -x.m, i: "Dépense : " + x.cat + (x.i ? " · " + x.i : ""), d: x.d, syn: true })), ...S.journees.flatMap((j) => (j.fo == null ? [] : [
    ...(j.fo > 0 ? [{ id: "f" + j.id, m: -j.fo, i: "Fond de change pris pour la journée", d: j.o, syn: true }] : []),
    ...(j.f ? [{ id: "r" + j.id, m: j.cash || 0, i: "Argent du tiroir retourné en caisse (clôture)", d: j.f, syn: true }] : []),
  ]))].sort((a, b) => a.d - b.d);
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  const submit = () => {
    const g = { ...f, m: toFcStr(f.m, cur, taux) };
    const e = checkCa(J, g);
    if (e) return notify(e);
    mutate((n) => applyCa(n, J, g));
    setF({ m: "", i: "" });
  };
  return (
    <>
      <h1>Caisse</h1>
      <div className="grid"><Kpi big label="Argent en caisse" amount={c.caisse} /></div>
      {J && J.fo != null && (
        <div className="card" style={{ marginTop: 12 }}>
          <Li a="Tiroir du jour" amount={tiroirJour(S, J)} />
          <div className="mu">Le fond de change et les ventes du jour sont dans le tiroir. Cet argent rejoint la caisse à la clôture.</div>
        </div>
      )}
      <div style={{ marginTop: 12 }}>
        {J ? (
          <div className="card">
            <CurSelect cur={cur} setCur={setCur} />
            <label>Chiffre d’affaires à ajouter ({cur})</label>
            <input type="number" inputMode="decimal" step="0.01" value={f.m} onChange={set("m")} />
            <label>Informations</label>
            <input value={f.i} onChange={set("i")} placeholder="Origine, remarque…" />
            <button onClick={submit}>Ajouter en caisse</button>
          </div>
        ) : <NoDay />}
      </div>
      <h2>Mouvements</h2>
      {!mouvements.length && <p className="mu">Aucun mouvement. Ajoutez l’argent de départ pour pouvoir faire des achats.</p>}
      {mouvements.slice().reverse().map((x) => (
        <div className="card" key={x.id}>
          <div className="row"><b className="num"><Money v={x.m} signed /></b><span className="mu">{dt(x.d)} · {hm(x.d)}</span></div>
          <div className="mu">{x.i}{x.adj && <> <span className="badge">ajustement</span></>}</div>
          {canDel(J, x) && !x.adj && !x.syn && <DelButton onConfirm={() => del("ca", x.id)} />}
        </div>
      ))}
    </>
  );
}
