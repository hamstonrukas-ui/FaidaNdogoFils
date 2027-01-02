// Contrôle hebdomadaire (le jeudi) : inventaire de tout le stock et de toute la caisse, puis ajustement.
import { calc, DEPART } from "./data.js";
import { uid } from "./format.js";
import { trimReserve } from "./actions.js";

export const JOUR_CONTROLE = 4; // 0 = dimanche … 4 = jeudi
const R = (x) => Math.round(x * 1e4) / 1e4;
const rempli = (v) => v != null && v !== "" && parseFloat(v) >= 0;
export const initCtl = () => ({ step: 1, cnt: {}, fc: "", usd: "", note: "", depart: false });
export const argentCompte = (f, taux) => R((parseFloat(f.fc) || 0) + (taux > 0 ? (parseFloat(f.usd) || 0) * taux : 0));

export function ecarts(S, c, f, taux) {
  const lines = c.rows.map((r) => {
    const sys = R(r.q), cnt = parseFloat(f.cnt[r.a.id]);
    // coût d'une unité : sert à valoriser ce qui est trouvé en plus
    let u = r.avg;
    if (!u) {
      for (const o of S.ops) for (const l of o.lines || []) if (l.a === r.a.id && l.q > 0) u = l.c / l.q;
    }
    return { a: r.a.id, sys, cnt, u: R(u), diff: R(cnt - sys) };
  });
  const exp = R(c.caisse), cash = argentCompte(f, taux);
  return { lines, faux: lines.filter((l) => l.diff !== 0), exp, cash, ec: R(cash - exp) };
}
export function checkComptage(c, J, f) {
  if (J) return "Clôturez d’abord la journée en cours : l’argent du tiroir doit retourner en caisse avant le contrôle.";
  const m = c.rows.filter((r) => !rempli(f.cnt[r.a.id])).length;
  if (m) return `Comptez les ${m} article(s) restant(s) (0 si vide).`;
  if (!rempli(f.fc) && !rempli(f.usd)) return "Entrez l’argent compté en caisse (0 si vide).";
  return null;
}
export const checkControle = (c, J, f) => checkComptage(c, J, f) || (f.note.trim() ? null : "Écrivez la conclusion du contrôle.");
export function applyControle(n, f, taux) {
  const k = ecarts(n, calc(n), f, taux), id = uid();
  (n.controles = n.controles || []).push({ id, d: Date.now(), note: (f.depart ? DEPART : "") + f.note.trim(), exp: k.exp, cash: k.cash, ec: k.ec, lines: k.faux.map((l) => ({ a: l.a, sys: l.sys, cnt: l.cnt, u: l.u })) });
  trimReserve(n, null, id); // ce qui manque est d'abord retiré de l'étagère, puis de la réserve
}
// Résumé de la période entre le contrôle précédent (ou 7 jours) et ce moment
export function bilan(S, c, depuis, fin) {
  const dans = (t) => t > depuis && t <= fin;
  const vs = S.ventes.filter((v) => dans(v.d) && v.mode !== "perte");
  const js = S.journees.filter((j) => j.f && dans(j.f));
  return {
    ventes: vs.reduce((a, v) => a + v.q * v.p, 0),
    benefice: vs.reduce((a, v) => a + v.q * v.p - (c.cost[v.id] || 0), 0),
    achats: S.ops.filter((o) => dans(o.d)).reduce((a, o) => a + o.m, 0),
    depenses: (S.depenses || []).filter((x) => dans(x.d)).reduce((a, x) => a + x.m, 0),
    jours: js.length,
    ecarts: js.reduce((a, j) => a + (j.ec || 0), 0),
  };
}
