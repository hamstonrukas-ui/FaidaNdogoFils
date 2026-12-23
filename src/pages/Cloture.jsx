import { Link } from "react-router-dom";
import { useStore } from "../store.jsx";
import { lastClosed, dayStats } from "../lib/data.js";
import { dl, fm, hm, qf } from "../lib/format.js";
import { applySeal, checkCloCheck, checkCloNext, checkSeal, cloCalc, initClo } from "../lib/actions.js";

export default function Cloture() {
  const { S, c, J, clo: stored, setClo, startDay, mutate, notify } = useStore();
  const clo = stored || initClo();
  const set = (p) => setClo((prev) => ({ ...(prev || initClo()), ...p }));

  if (!J) return (
    <>
      <h1>Clôture de la journée</h1>
      <div className="card">
        <b>Aucune journée à clôturer</b>
        <p className="mu">La journée est déjà clôturée, ou n’a pas été commencée.</p>
        <button onClick={startDay}>Commencer une nouvelle journée</button>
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
          {c.rows.map((r) => (
            <div style={{ marginTop: 12 }} key={r.a.id}>
              <div className="row"><b>{r.a.n}</b><span className="mu">hier {last?.stock?.[r.a.id] != null ? qf(last.stock[r.a.id]) : "—"} · système {qf(r.q)}</span></div>
              <input type="number" inputMode="decimal" placeholder={`Stock physique (${r.a.u})`} value={clo.cnt[r.a.id] ?? ""}
                onChange={(e) => { const v = e.target.value; setClo((prev) => { const p = prev || initClo(); return { ...p, cnt: { ...p.cnt, [r.a.id]: v } }; }); }} />
            </div>
          ))}
          <button onClick={next}>Voir le résumé</button>
        </div>
      </>
    );
  }

  const k = cloCalc(S, c, clo), s = dayStats(S, J, c);
  const check = () => { const e = checkCloCheck(k, clo); if (e) return notify(e); set({ chk: true }); };
  const seal = () => {
    const e = checkSeal(J, k, clo);
    if (e) return notify(e);
    mutate((n) => applySeal(n, J, k, clo));
    setClo(null);
    notify("Journée clôturée. Bonne soirée !", "ok");
  };
  const ec = (parseFloat(clo.cash) || 0) - k.exp, ok = Math.abs(ec) < 0.005;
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
              <input type="number" inputMode="decimal" step="0.01" placeholder="Prix de vente unitaire ($)" value={x.raw}
                onChange={(e) => { const v = e.target.value; setClo((prev) => { const p = prev || initClo(); return { ...p, chk: false, pr: { ...p.pr, [x.id]: v } }; }); }} />
            </div>
          ))}
        </div>
      ) : <div className="card mu">Aucune vente oubliée : le stock physique correspond au système.</div>}
      {k.sur.length > 0 && <div className="msg warn"><b>Stock physique supérieur au système :</b> {k.sur.map((x) => `${x.r.a.n} (+${qf(x.q)})`).join(", ")}. Un achat n’a peut-être pas été saisi : à investiguer.</div>}
      <div className="card">
        <div className="row"><span>Attendu en caisse</span><b className="num">{fm(k.exp)}</b></div>
        <label>Argent physique compté ($)</label>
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
