import { useStore } from "../store.jsx";
import DepenseForm from "../components/DepenseForm.jsx";
import { DelButton, Kpi, Money, NoDay, StaleBanner } from "../components/ui.jsx";
import { dayStats, tiroirJour } from "../lib/data.js";
import { hm } from "../lib/format.js";

export default function Depenses() {
  const { S, c, J, del } = useStore();
  if (!J) return <><h1>Dépenses</h1><NoDay text="Commencez la journée pour enregistrer une dépense." /></>;
  const s = dayStats(S, J, c);
  return (
    <>
      <h1>Dépenses</h1>
      <StaleBanner />
      <div className="grid">
        <Kpi label="Argent en caisse" amount={c.caisse} />
        {J.fo != null && <Kpi label="Argent du tiroir" amount={tiroirJour(S, J)} />}
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <DepenseForm />
      </div>
      <h2>Dépenses de la journée</h2>
      <div className="grid"><Kpi label="Total" amount={s.dep} /></div>
      {!s.deps.length && <p className="mu" style={{ marginTop: 12 }}>Aucune dépense pour l’instant.</p>}
      <div style={{ marginTop: 12 }}>
        {s.deps.slice().reverse().map((x) => (
          <div className="card" key={x.id}>
            <div className="row"><b className="num"><Money v={x.m} /></b><span className="badge">{x.src === "tiroir" ? "Tiroir" : "Caisse"}</span></div>
            <div className="mu">{hm(x.d)} · {x.cat}{x.i ? " · " + x.i : ""}</div>
            <DelButton onConfirm={() => del("dep", x.id)} />
          </div>
        ))}
      </div>
    </>
  );
}
