import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store.jsx";
import { dl, fm, toFcStr, usdText } from "../lib/format.js";
import { isStale } from "../lib/data.js";

// Montant en francs (principal) avec, en petit dessous, le même montant en dollars
export function Money({ v, signed }) {
  const { taux } = useStore();
  const sg = signed ? (v < 0 ? "− " : "+ ") : "";
  return (
    <span className="money">
      <span>{sg + fm(signed ? Math.abs(v) : v)}</span>
      {taux > 0 && <small className="usd">{sg + usdText(signed ? Math.abs(v) : v, taux)}</small>}
    </span>
  );
}
export function CurSelect({ cur, setCur }) {
  const { taux } = useStore();
  if (!(taux > 0)) return null;
  return (
    <>
      <label>Devise de saisie</label>
      <select className="cur" value={cur} onChange={(e) => setCur(e.target.value)}><option value="FC">FC (franc)</option><option value="USD">USD (dollar)</option></select>
    </>
  );
}
export const Kpi = ({ label, value, amount, big, sub }) => (
  <div className={"k" + (big ? " big" : "")}><small>{label}</small><b className="num">{amount != null ? <Money v={amount} /> : value}</b>{sub && <small>{sub}</small>}</div>
);
export const Li = ({ a, b, amount, signed, cls }) => (
  <div className="row li"><span>{a}</span><b className={"num " + (cls || "")}>{amount != null ? <Money v={amount} signed={signed} /> : b}</b></div>
);
// Ouverture de la journée : on peut prendre un petit fond de change dans la caisse pour rendre la monnaie
export function StartDayForm() {
  const { startDay, taux, c } = useStore();
  const [fo, setFo] = useState("");
  const [cur, setCur] = useState("FC");
  return (
    <>
      <CurSelect cur={cur} setCur={setCur} />
      <label>Fond de change ({cur}) : argent pris dans la caisse pour rendre la monnaie</label>
      <input type="number" inputMode="decimal" step="0.01" value={fo} onChange={(e) => setFo(e.target.value)} placeholder="0" />
      <div className="mu" style={{ marginTop: 4 }}>Argent disponible en caisse : {fm(c.caisse)}</div>
      <button onClick={() => startDay(toFcStr(fo, cur, taux))}>Commencer la journée</button>
    </>
  );
}
export function NoDay() {
  return (
    <div className="card warn">
      <b>Aucune journée ouverte</b>
      <p className="mu">Commencez la journée pour enregistrer des ventes, des achats ou des mouvements de caisse.</p>
      <StartDayForm />
    </div>
  );
}
export function StaleBanner() {
  const { J } = useStore();
  return isStale(J) ? (
    <div className="msg warn">La journée du {dl(J.o)} n’a pas été clôturée. <Link to="/cloture">Clôturer maintenant</Link></div>
  ) : null;
}
export function DelButton({ onConfirm }) {
  const [arm, setArm] = useState(false);
  useEffect(() => {
    if (!arm) return;
    const t = setTimeout(() => setArm(false), 4000);
    return () => clearTimeout(t);
  }, [arm]);
  return <button className="sm warn" onClick={() => (arm ? onConfirm() : setArm(true))}>{arm ? "Confirmer la suppression" : "Supprimer"}</button>;
}
