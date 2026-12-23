import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store.jsx";
import { dl } from "../lib/format.js";
import { isStale } from "../lib/data.js";

export const Kpi = ({ label, value, big }) => (
  <div className={"k" + (big ? " big" : "")}><small>{label}</small><b className="num">{value}</b></div>
);
export const Li = ({ a, b, cls }) => (
  <div className="row li"><span>{a}</span><b className={"num " + (cls || "")}>{b}</b></div>
);
export function NoDay() {
  const { startDay } = useStore();
  return (
    <div className="card warn">
      <b>Aucune journée ouverte</b>
      <p className="mu">Commencez la journée pour enregistrer des ventes, des achats ou des mouvements de caisse.</p>
      <button onClick={startDay}>Commencer la journée</button>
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
