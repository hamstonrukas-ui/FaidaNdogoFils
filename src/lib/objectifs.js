// Vision, objectifs et stratégies : année, trimestres, mois. Un objectif chiffré (ventes, en FC) peut être comparé aux ventes réelles.
import { uid } from "./format.js";
import { departDe } from "./data.js";

export const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
export const TRIMESTRES = [["1er trimestre", "janvier à mars"], ["2e trimestre", "avril à juin"], ["3e trimestre", "juillet à septembre"], ["4e trimestre", "octobre à décembre"]];

// t = "annee" (p = 0), "trimestre" (p = 1 à 4) ou "mois" (p = 1 à 12)
export const getObjectif = (S, a, t, p) => (S.objectifs || []).filter((x) => x.a === a && x.t === t && x.p === p).sort((x, y) => (y.d || 0) - (x.d || 0))[0] || null;

export function bornes(a, t, p) {
  if (t === "annee") return [new Date(a, 0, 1).getTime(), new Date(a + 1, 0, 1).getTime()];
  if (t === "trimestre") return [new Date(a, (p - 1) * 3, 1).getTime(), new Date(a, p * 3, 1).getTime()];
  return [new Date(a, p - 1, 1).getTime(), new Date(a, p, 1).getTime()];
}
// Ventes réalisées pendant la période (montant vendu, dettes comprises)
export function realise(S, a, t, p) {
  const [d0, d1] = bornes(a, t, p), t0 = departDe(S)?.d ?? 0; // les ventes d'essai ne comptent pas
  return S.ventes.reduce((s, v) => { const d = v.dt || v.d; return v.d > t0 && d >= d0 && d < d1 ? s + v.q * v.p : s; }, 0);
}

export function checkObjectif(f) {
  if (f.c !== "" && f.c != null && !(parseFloat(f.c) >= 0)) return "Entrez un objectif chiffré valide (0 ou plus), ou laissez le champ vide.";
  return null;
}
// Enregistre l'objectif d'une période ; tout vide = on l'efface
export function applyObjectif(n, f) {
  n.objectifs = n.objectifs || [];
  let x = n.objectifs.find((e) => e.a === f.a && e.t === f.t && e.p === f.p);
  const vide = !String(f.o || "").trim() && !String(f.s || "").trim() && (f.c === "" || f.c == null);
  if (vide) { if (x) n.objectifs = n.objectifs.filter((e) => e !== x); return; }
  if (!x) { x = { id: uid(), a: f.a, t: f.t, p: f.p }; n.objectifs.push(x); }
  x.o = String(f.o || "").trim();
  x.s = String(f.s || "").trim();
  x.d = Date.now();
  if (f.c === "" || f.c == null) delete x.c; else x.c = parseFloat(f.c);
}
