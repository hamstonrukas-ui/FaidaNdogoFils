import { useEffect, useState } from "react";
import { useStore } from "../store.jsx";
import { DelButton, Li } from "../components/ui.jsx";
import { SearchBox } from "../components/Recherche.jsx";
import { chercher } from "../lib/classement.js";
import { art, DEPART } from "../lib/data.js";
import { dl, fm, hm, qf } from "../lib/format.js";
import { applyControle, bilan, checkComptage, checkControle, ecarts, initCtl } from "../lib/controle.js";

const SEMAINE = 7 * 24 * 3600 * 1000;

export default function Controle() {
  const { S, c, J, taux, user, mutate, notify, del } = useStore();
  const cle = "gm:controle:" + user.id;
  // Le comptage est gardé sur le téléphone : une coupure de courant ne l'efface pas
  const [f, setF] = useState(() => { try { return { ...initCtl(), ...JSON.parse(localStorage.getItem(cle)) }; } catch { return initCtl(); } });
  useEffect(() => { try { localStorage.setItem(cle, JSON.stringify(f)); } catch { /* ignoré */ } }, [f, cle]);
  const [q, setQ] = useState("");
  const set = (p) => setF((x) => ({ ...x, ...p }));

  const liste = (S.controles || []).slice().sort((a, b) => a.d - b.d);
  const dernier = liste[liste.length - 1];
  const b = bilan(S, c, dernier ? dernier.d : Date.now() - SEMAINE, Date.now());
  const k = f.step === 2 && !checkComptage(c, J, f) ? ecarts(S, c, f, taux) : null;
  const valeur = k ? k.faux.reduce((t, l) => t + l.diff * l.u, 0) : 0;
  const comptes = c.rows.filter((r) => (f.cnt[r.a.id] ?? "") !== "").length;

  const voir = () => { const e = checkComptage(c, J, f); if (e) return notify(e); set({ step: 2 }); window.scrollTo(0, 0); };
  const valider = () => {
    const e = checkControle(c, J, f);
    if (e) return notify(e);
    if (f.depart && !window.confirm("Démarrage officiel : les totaux repartiront de zéro. Confirmer ?")) return;
    mutate((n) => applyControle(n, f, taux));
    setF(initCtl());
    notify("Contrôle terminé : le stock et la caisse sont ajustés. Bon travail !", "ok");
  };

  return (
    <>
      <h1>Contrôle du stock et de la caisse</h1>
      <label className="row" style={{ justifyContent: "flex-start", gap: 10, marginBottom: 12 }}>
        <input type="checkbox" checked={!!f.depart} onChange={(e) => set({ depart: e.target.checked })} style={{ width: 22, minHeight: 22 }} />
        <span>Démarrage officiel (la période d’avant devient la période d’essai)</span>
      </label>
      <div className="card">
        <b>{dernier ? `Depuis le contrôle du ${dl(dernier.d)}` : "Les 7 derniers jours"}</b>
        <Li a="Ventes" amount={b.ventes} />
        <Li a="Bénéfice sur les ventes" amount={b.benefice} />
        <Li a="Achats" amount={b.achats} />
        <Li a="Dépenses" amount={b.depenses} />
        <Li a={`Écarts de caisse (${b.jours} journée(s) clôturée(s))`} amount={b.ecarts} signed />
      </div>

      {J ? <div className="msg warn">Clôturez d’abord la journée en cours, puis revenez ici.</div> : !k ? (
        <div className="card">
          <b>Comptage : {comptes} / {c.rows.length} articles</b>
          <div className="mu">Comptez tout : étagère et réserve ensemble.</div>
          <div style={{ marginTop: 10 }}><SearchBox q={q} setQ={setQ} /></div>
          {chercher(c.rows, q).map((r) => (
            <div key={r.a.id}>
              <label>{r.a.n} ({r.a.u})</label>
              <input type="number" inputMode="decimal" placeholder="Quantité comptée" value={f.cnt[r.a.id] ?? ""}
                onChange={(e) => { const v = e.target.value; setF((x) => ({ ...x, cnt: { ...x.cnt, [r.a.id]: v } })); }} />
            </div>
          ))}
          <label>Argent total en caisse (FC)</label>
          <input type="number" inputMode="decimal" value={f.fc} onChange={(e) => set({ fc: e.target.value })} />
          {taux > 0 && (
            <>
              <label>Dollars en caisse (USD), s’il y en a</label>
              <input type="number" inputMode="decimal" value={f.usd} onChange={(e) => set({ usd: e.target.value })} />
            </>
          )}
          <button onClick={voir}>Voir les écarts</button>
        </div>
      ) : (
        <>
          <div className={"card" + (k.faux.length ? " warn" : "")}>
            <b>Stock : {k.faux.length ? `${k.faux.length} écart(s)` : "exact"}</b>
            {k.faux.map((l) => <Li key={l.a} a={`${art(S, l.a)?.n ?? "?"} : système ${qf(l.sys)}, compté ${qf(l.cnt)}`} b={(l.diff > 0 ? "+" : "") + qf(l.diff)} />)}
            {k.faux.length > 0 && <div className="mu">Valeur de l’écart au prix d’achat : {fm(valeur)}</div>}
          </div>
          <div className={"card" + (k.ec ? " warn" : "")}>
            <b>Caisse : {k.ec === 0 ? "exacte" : k.ec < 0 ? `MANQUANT de ${fm(-k.ec)}` : `SURPLUS de ${fm(k.ec)}`}</b>
            <Li a="Attendu" amount={k.exp} />
            <Li a="Compté" amount={k.cash} />
          </div>
          <div className="card">
            <label>Conclusion du contrôle</label>
            <textarea value={f.note} onChange={(e) => set({ note: e.target.value })} />
            <button onClick={valider}>Valider et ajuster</button>
            <button className="ghost" style={{ marginLeft: 8 }} onClick={() => set({ step: 1 })}>Recompter</button>
            <div className="mu" style={{ marginTop: 8 }}>Le système prendra les quantités et l’argent que vous avez comptés.</div>
          </div>
        </>
      )}

      {liste.length > 0 && <h2>Contrôles précédents</h2>}
      {liste.slice().reverse().map((x, i) => (
        <div className="card" key={x.id}>
          <b>{dl(x.d)} · {hm(x.d)}</b>
          <Li a="Écart de caisse" amount={x.ec} signed />
          {x.lines.map((l) => <div className="mu" key={l.a}>{art(S, l.a)?.n ?? "?"} : {qf(l.sys)} → {qf(l.cnt)}</div>)}
          {x.note.startsWith(DEPART) && <span className="badge">Démarrage officiel</span>}
          <p style={{ whiteSpace: "pre-wrap" }}>{x.note.replace(DEPART, "")}</p>
          {i === 0 && <DelButton onConfirm={() => del("ctl", x.id)} />}
        </div>
      ))}
    </>
  );
}
