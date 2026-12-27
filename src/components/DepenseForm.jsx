import { useState } from "react";
import { useStore } from "../store.jsx";
import { CurSelect } from "./ui.jsx";
import { tiroirJour } from "../lib/data.js";
import { convText, fm, toFcStr } from "../lib/format.js";
import { CATEGORIES, MONTANT_PREVU, applyDepense, checkDepense } from "../lib/actions.js";

// Formulaire de dépense (transport, salaire, loyer…) : utilisé sur l'Accueil et sur la page Dépenses
export default function DepenseForm({ onDone, onCancel }) {
  const { S, c, J, taux, mutate, notify } = useStore();
  const [f, setF] = useState({ cat: "", i: "", m: "", mAuto: false, src: "" });
  const [cur, setCur] = useState("FC");
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));
  // Choisir un motif qui a un montant prévu (ex. transport + restauration) propose ce montant ; il reste modifiable
  const pickCat = (e) => {
    const cat = e.target.value, prevu = MONTANT_PREVU[cat];
    setF((p) => ({ ...p, cat, ...(prevu && (p.m === "" || p.mAuto) ? { m: convText(String(prevu), "FC", cur, taux), mAuto: true } : !prevu && p.mAuto ? { m: "", mAuto: false } : {}) }));
  };
  const changeCur = (next) => { setF((p) => ({ ...p, m: convText(p.m, cur, next, taux) })); setCur(next); };
  if (!J) return null;

  const drawer = J.fo != null;
  const src = f.src || (drawer ? "tiroir" : "caisse"); // par défaut : l'argent du tiroir
  const submit = () => {
    const g = { ...f, src, m: toFcStr(f.m, cur, taux) };
    const e = checkDepense(S, c, J, g);
    if (e) return notify(e);
    mutate((n) => applyDepense(n, J, g));
    setF({ cat: "", i: "", m: "", mAuto: false, src: "" });
    notify("Dépense enregistrée.", "ok");
    if (onDone) onDone();
  };
  return (
    <>
      <div className="mu">Une sortie d’argent qui n’est pas un achat de marchandise : transport, salaire, loyer…</div>
      <label>Motif</label>
      <select value={f.cat} onChange={pickCat}>
        <option value="">Choisir le motif</option>
        {CATEGORIES.map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
      <label>Précision, facultatif</label>
      <input value={f.i} onChange={set("i")} placeholder="Ex. transport de la nouvelle marchandise" />
      <label>Argent pris dans…</label>
      <select value={src} onChange={set("src")}>
        {drawer && <option value="tiroir">le tiroir du jour</option>}
        <option value="caisse">la caisse</option>
      </select>
      <div className="mu" style={{ marginTop: 4 }}>Disponible : {drawer ? `tiroir ${fm(tiroirJour(S, J))} · ` : ""}caisse {fm(c.caisse)}</div>
      <CurSelect cur={cur} setCur={changeCur} />
      <label>Montant ({cur})</label>
      <input type="number" inputMode="decimal" step="0.01" value={f.m} onChange={(e) => { const x = e.target.value; setF((p) => ({ ...p, m: x, mAuto: false })); }} />
      {MONTANT_PREVU[f.cat] && <div className="mu" style={{ marginTop: 4 }}>Montant prévu : {fm(MONTANT_PREVU[f.cat])} par jour. Modifiez-le si besoin.</div>}
      <button onClick={submit}>Enregistrer la dépense</button>
      {onCancel && <button className="ghost" style={{ marginLeft: 8 }} onClick={onCancel}>Annuler</button>}
    </>
  );
}
