// Historique d'un article : achats, ventes, détails, réserve, contrôles, avec le stock restant après chaque mouvement.
import { art } from "./data.js";
import { fm, qf } from "./format.js";

const R = (x) => Math.round(x * 1e4) / 1e4;

export function historique(S, c, id) {
  const ev = [], nom = (a) => art(S, a)?.n ?? "?";
  const tot = { achatQ: 0, achatM: 0, venteQ: 0, venteM: 0, benefice: 0 };
  const add = (t, type, titre, q, info = "") => ev.push({ t, type, titre, q: R(q), info });

  S.ops.forEach((o) => {
    if (o.status === "en cours") return;
    (o.lines || []).forEach((l) => {
      if (l.a !== id) return;
      tot.achatQ += l.q; tot.achatM += l.c;
      add(o.d2 || o.d, "achat", "Achat reçu", l.q, `${fm(l.c)} au total · ${fm(l.c / l.q)} l’unité · ${o.src === "apport" ? "apport externe" : "caisse"}${o.i ? " · " + o.i : ""}`);
    });
  });
  S.ventes.forEach((v) => {
    if (v.a !== id) return;
    const m = v.q * v.p, b = m - (c.cost[v.id] || 0), perte = v.mode === "perte";
    tot.benefice += b;
    if (!perte) { tot.venteQ += v.q; tot.venteM += m; }
    const mode = perte ? "perte" : v.mode === "dette" ? (v.paid ? "dette payée" : "dette non payée") : "comptant";
    add(v.d, "vente", perte ? "Perte" : v.client === "Clôture" ? "Vente retrouvée à la clôture" : "Vente", -v.q,
      `${fm(m)} · ${fm(v.p)} l’unité · ${mode}${v.client && v.client !== "Clôture" ? " · " + v.client : ""} · bénéfice ${fm(b)}`);
  });
  S.details.forEach((d) => {
    if (d.a === id) add(d.d, "detail", "Ouvert pour le détail", -d.q, `a donné ${qf(d.q2)} × ${nom(d.to)}`);
    if (d.to === id) add(d.d, "detail", "Obtenu par détail", d.q2, `à partir de ${qf(d.q)} × ${nom(d.a)}`);
  });
  (S.reserves || []).forEach((x) => {
    if (x.a !== id) return;
    // +1 ms : la mise en réserve se lit après le détail qui l'a créée
    add(x.d + 1, "reserve", x.q > 0 ? "Mis en réserve" : "Sorti de la réserve", 0, `${qf(Math.abs(x.q))} · le stock total ne change pas`);
  });
  (S.controles || []).forEach((x) => x.lines.forEach((l) => {
    if (l.a === id) add(x.d, "controle", "Ajustement au contrôle", l.cnt - l.sys, `système ${qf(l.sys)}, compté ${qf(l.cnt)}`);
  }));

  ev.sort((a, b) => a.t - b.t);
  let stock = 0;
  ev.forEach((e) => { stock = R(Math.max(0, stock + e.q)); e.reste = stock; });
  return { mouvements: ev.reverse(), tot, stock: c.rows.find((r) => r.a.id === id)?.q ?? 0 };
}
