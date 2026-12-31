 import { Link } from "react-router-dom";
import { useState } from "react";
import { useStore } from "../store.jsx";
import { SearchBox } from "../components/Recherche.jsx";
import { chercher } from "../lib/classement.js";
import { CurSelect, Li, Money, StartDayForm } from "../components/ui.jsx";
import { lastClosed, dayStats, reserveOf } from "../lib/data.js";
import { dl, fm, hm, qf, toFcStr } from "../lib/format.js";
import { applySeal, checkCloCheck, checkCloNext, checkSeal, cloCalc, initClo } from "../lib/actions.js";

export default function Cloture() {
  const { S, c, J, taux, clo: stored, setClo, mutate, notify } = useStore();
  const [q, setQ] = useState("");
  const [cashCur, setCashCur] = useState("FC");
  const clo = stored || initClo();
  const set = (p) => setClo((prev) => ({ ...(prev || initClo()), ...p }));

  if (!J) return (
    <>
      <h1>Clôture de la journée</h1>
      <div className="card">
        <b>Aucune journée à clôturer</b>
        <p className="mu">La journée est déjà clôturée, ou n’a pas été commencée.</p>
        <StartDayForm />
      </div>
      <p><Link to="/journees">Voir les journées</Link></p>
    </>
  );

  const head = <><h1>Clôture de la journée</h1><p className="mu" style={{ marginTop: -8 }}>{dl(J.o)} · ouverte à {hm(J.o)}</p></>;
  if (!c.rows.length) return <>{head}<p className="mu">Créez d’abord vos articles.</p></>;

  if (clo.step === 1) {
    const last = lastClosed(S);
    const next = () => { const e = checkCloNext(c, clo); if (e) return notify(e); set({ step: 2, chk: false }); window.scrollTo(0, 0); };
    return (
      <>
        {head}
        <div className="card">
          <div className="mu">Étape 1 sur 2 : comptez le stock physique de chaque article. Une baisse par rapport au stock du système signale une vente non enregistrée.</div>
          <div style={{ marginTop: 12 }}><SearchBox q={q} setQ={setQ} /></div>
          {chercher(c.rows, q).map((r) => (
            <div style={{ marginTop: 12 }} key={r.a.id}>
              <div className="row"><b>{r.a.n}</b><span className="mu">hier {last?.stock?.[r.a.id] != null ? qf(last.stock[r.a.id]) : "—"} · système {qf(r.q)}</span></div>
              <input type="number" inputMode="decimal" placeholder={reserveOf(S, c, r.a.id) > 0 ? `Étagère + réserve (${r.a.u})` : `Stock physique (${r.a.u})`} value={clo.cnt[r.a.id] ?? ""}
                onChange={(e) => { const v = e.target.value; setClo((prev) => { const p = prev || initClo(); return { ...p, cnt: { ...p.cnt, [r.a.id]: v } }; }); }} />
            </div>
          ))}
          <button onClick={next}>Voir le résumé</button>
        </div>
      </>
    );
  }

  const k = cloCalc(S, c, clo, J), s = dayStats(S, J, c), drawer = J.fo != null;
  const cloFc = { ...clo, cash: toFcStr(clo.cash, cashCur, taux) }; // l'argent compté est converti en FC
  const check = () => { const e = checkCloCheck(k, cloFc); if (e) return notify(e); set({ chk: true }); };
  const seal = () => {
    const e = checkSeal(J, k, cloFc);
    if (e) return notify(e);
    mutate((n) => applySeal(n, J, k, cloFc));
    setClo(null);
    notify(drawer ? "Journée clôturée. L’argent du tiroir est retourné en caisse." : "Journée clôturée. Bonne soirée !", "ok");
  };
  const ec = (parseFloat(cloFc.cash) || 0) - k.exp, ok = Math.abs(ec) < 0.005;
  const col = ok ? "var(--ok)" : ec < 0 ? "var(--rd)" : "var(--gd)";
  return (
    <>
      {head}
      <div className="card"><b>Ventes déjà enregistrées aujourd’hui</b><div className="mu">{s.vs.length} vente(s) · {fm(s.tot)}{s.dett ? ` dont ${fm(s.dett)} en dette` : ""}</div></div>
      {k.nw.length > 0 ? (
        <div className="card">
          <b>Ventes non enregistrées trouvées</b>
          {k.nw.map((x) => (
            <div style={{ marginTop: 10 }} key={x.id}>
              <div className="row"><span>{x.r.a.n}</span><span className="mu">vendu {qf(x.q)}</span></div>
              <input type="number" inputMode="decimal" step="0.01" placeholder="Prix de vente unitaire (FC)" value={x.raw}
                onChange={(e) => { const v = e.target.value; setClo((prev) => { const p = prev || initClo(); return { ...p, chk: false, pr: { ...p.pr, [x.id]: v } }; }); }} />
            </div>
          ))}
        </div>
      ) : <div className="card mu">Aucune vente oubliée : le stock physique correspond au système.</div>}
      {k.sur.length > 0 && <div className="msg warn"><b>Stock physique supérieur au système :</b> {k.sur.map((x) => `${x.r.a.n} (+${qf(x.q)})`).join(", ")}. Un achat n’a peut-être pas été saisi : à investiguer.</div>}
      <div className="card">
        {drawer && <Li a="Fond de change" amount={k.fo} />}
        <Li a="Ventes encaissées du jour" amount={k.base.ventes} />
        {k.nwTot > 0 && <Li a="Ventes oubliées retrouvées" amount={k.nwTot} />}
        {k.base.dettes > 0 && <Li a="Dettes encaissées aujourd’hui" amount={k.base.dettes} />}
        {k.sorties > 0 && <Li a="Dépenses payées avec le tiroir" amount={-k.sorties} />}
        <div className="row li"><b>{drawer ? "Attendu dans le tiroir" : "Recette attendue"}</b><b className="num"><Money v={k.exp} /></b></div>
        <div className="mu">{drawer ? "Comptez tout l’argent du tiroir. Il retourne directement en caisse à la clôture." : "Le fond de caisse et les achats ne sont pas comptés ici : comptez seulement l’argent des ventes du jour."}</div>
        <CurSelect cur={cashCur} setCur={setCashCur} />
        <label>{drawer ? "Argent compté dans le tiroir" : "Recette du jour comptée"} ({cashCur})</label>
        <input type="number" inputMode="decimal" step="0.01" value={clo.cash} onChange={(e) => set({ cash: e.target.value, chk: false })} />
        <button onClick={check}>Vérifier la caisse</button>
        <button className="ghost" style={{ marginLeft: 8 }} onClick={() => set({ step: 1 })}>Retour au comptage</button>
      </div>
      {clo.chk && (
        <>
          <div className="msg" style={{ borderColor: col, color: col }} role="status">
            <b>{ok ? "Caisse exacte." : ec < 0 ? `MANQUANT de ${fm(-ec)} : à signaler et investiguer.` : `SURPLUS de ${fm(ec)} : à investiguer.`}</b>
          </div>
          <div className="card">
            <label>Conclusion de la journée</label>
            <textarea value={clo.note} onChange={(e) => set({ note: e.target.value })} />
            <button onClick={seal}>Clôturer la journée</button>
            <div className="mu" style={{ marginTop: 8 }}>Une fois clôturée, la journée ne peut plus être modifiée.</div>
          </div>
        </>
      )}
    </>
  );
}
