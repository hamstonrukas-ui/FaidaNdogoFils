import { useState } from "react";
import { useStore } from "../store.jsx";
import { dt, fm, hm, usdText } from "../lib/format.js";
import { applyRate, checkRate } from "../lib/actions.js";

export default function Parametres() {
  const { S, taux, mutate, notify } = useStore();
  const [v, setV] = useState(taux ? String(taux) : "");
  const t = parseFloat(v);
  const submit = () => {
    const e = checkRate(v);
    if (e) return notify(e);
    mutate((n) => applyRate(n, v));
    notify("Taux enregistré.", "ok");
  };
  return (
    <>
      <h1>Paramètres</h1>
      <div className="card">
        <b>Taux de change</b>
        <p className="mu">Le franc congolais (FC) est la devise principale. Le dollar (USD) s’affiche en petit, en dessous. Combien de FC valent 1 USD aujourd’hui ?</p>
        <label>1 USD = … FC</label>
        <input type="number" inputMode="decimal" step="0.01" value={v} onChange={(e) => setV(e.target.value)} placeholder="Ex. 2800" />
        {t > 0 && <p className="mu">Exemple : 10 $ = {fm(10 * t)} · 10 000 FC = {usdText(10000, t)}</p>}
        <button onClick={submit}>Enregistrer le taux</button>
        {S.params.d && <p className="mu">Dernière mise à jour : {dt(S.params.d)} à {hm(S.params.d)}</p>}
      </div>
      <p className="mu">Les montants sont toujours enregistrés en francs. Changer le taux change seulement l’affichage en dollars, y compris pour les journées passées.</p>
    </>
  );
}
