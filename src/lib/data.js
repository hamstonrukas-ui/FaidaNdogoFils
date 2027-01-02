// Calculs : caisse, stock par lots (le plus ancien vendu en premier), bénéfice, statistiques d'une journée
export const emptyS = () => ({ articles: [], ca: [], ops: [], ventes: [], details: [], journees: [], depenses: [], reserves: [], controles: [], params: { id: null, taux: null, d: null } });
export const openDay = (S) => S.journees.find((j) => !j.f) || null;
export const lastClosed = (S) => S.journees.filter((j) => j.f).sort((a, b) => b.f - a.f)[0] || null;
export const art = (S, id) => S.articles.find((a) => a.id === id);
export const stockOf = (c, id) => c.rows.find((x) => x.a.id === id) || { q: 0, avg: 0 };
// Stock détails : le stock total d'un article = étagère (vendable) + réserve. Seuls les mouvements de la réserve sont notés.
export const reserveNote = (S, id) => Math.round((S.reserves || []).filter((x) => x.a === id).reduce((t, x) => t + x.q, 0) * 1e4) / 1e4;
export const reserveOf = (S, c, id) => Math.max(0, Math.min(reserveNote(S, id), stockOf(c, id).q));
export const etagereOf = (S, c, id) => Math.max(0, Math.round((stockOf(c, id).q - reserveOf(S, c, id)) * 1e4) / 1e4);
// Démarrage officiel : un contrôle marqué, à partir duquel les totaux repartent de zéro (l'essai reste dans l'historique)
export const DEPART = "[DÉPART] ";
export const departDe = (S) => (S.controles || []).filter((x) => x.note.startsWith(DEPART)).sort((a, b) => a.d - b.d).slice(-1)[0] || null;
export const canDel = (J, x) => !!J && x.j === J.id;
export const isStale = (J) => !!J && new Date(J.o).toDateString() !== new Date().toDateString();
export function dueCount(S) {
  const t = new Date().setHours(23, 59, 59, 999);
  return S.ventes.filter((v) => v.mode === "dette" && !v.paid && v.e && new Date(v.e).getTime() <= t).length;
}

// Une journée avec fond de change (fo défini) a un tiroir : le fond est pris dans la caisse à l'ouverture,
// les ventes encaissées y entrent, et tout l'argent compté retourne en caisse à la clôture.
const inDay = (D, t) => t >= D.o && (D.f == null || t <= D.f);
export const dayAt = (S, t) => [...S.journees].reverse().find((D) => inDay(D, t)) || null;

export function calc(S) {
  const dep0 = departDe(S), t0 = dep0 ? dep0.d : 0; // totaux comptés depuis le démarrage officiel
  const ev = [], lots = {}, profit = {}, cost = {}, n = {};
  let caNeuf = 0, caIn = 0, adj = 0, sp = 0, apport = 0, enc = 0, encN = 0, achats = 0, cash = 0, dette = 0, legacy = 0, depCaisse = 0, dep = 0;
  (S.depenses || []).forEach((x) => { if (x.d > t0) dep += x.m; if (x.src === "caisse") depCaisse += x.m; }); // dépenses payées avec la caisse
  S.ca.forEach((x) => { if (x.adj) adj += x.m; else { caIn += x.m; if (x.d > t0) caNeuf += x.m; } });
  if (dep0) caNeuf += dep0.cash; // capital de départ : l'argent compté ce jour-là
  S.ops.forEach((o) => {
    if (o.src === "apport" && o.d > t0) apport += o.m;
    if (o.status === "en cours") { enc += o.m; encN++; if (o.src === "caisse") sp += o.m; }
    else {
      let real = 0;
      o.lines.forEach((l) => { real += l.c; ev.push({ t: o.d2 || o.d, k: "lot", a: l.a, q: l.q, c: l.c }); });
      if ((o.d2 || o.d) > t0) achats += real;
      if (o.src === "caisse") sp += real;
    }
  });
  S.details.forEach((d) => ev.push({ t: d.d, k: "det", d }));
  S.ventes.forEach((v) => ev.push({ t: v.d, k: "vte", v }));
  (S.controles || []).forEach((x) => ev.push({ t: x.d, k: "ctl", x }));
  ev.sort((x, y) => x.t - y.t);
  const take = (a, q) => {
    let c = 0;
    for (const l of lots[a] || []) {
      if (q <= 1e-9) break;
      const u = Math.min(l.left, q);
      c += u * l.u; l.left -= u; q -= u;
    }
    return c;
  };
  const add = (a, q, c, lb) => {
    n[a] = (n[a] || 0) + 1;
    (lots[a] = lots[a] || []).push({ n: n[a], left: q, u: q ? c / q : 0, lb });
  };
  ev.forEach((e) => {
    if (e.k === "lot") add(e.a, e.q, e.c, "Achat");
    else if (e.k === "det") add(e.d.to, e.d.q2, take(e.d.a, e.d.q), "Détail");
    else if (e.k === "ctl") {
      e.x.lines.forEach((l) => {
        const diff = l.cnt - l.sys;
        if (diff > 0) add(l.a, diff, diff * l.u, "Inventaire");
        else { const perte = take(l.a, -diff); if (e.t > t0) profit[l.a] = (profit[l.a] || 0) - perte; } // manquant : perte au prix d'achat
      });
    } else {
      const v = e.v, c2 = take(v.a, v.q), r = v.q * v.p;
      cost[v.id] = c2;
      if (v.d > t0) profit[v.a] = (profit[v.a] || 0) + r - c2;
      if (v.mode !== "dette" || v.paid) {
        cash += r;
        const D = dayAt(S, v.mode === "dette" ? (v.pd ?? v.d) : v.d);
        if (!(D && D.fo != null)) legacy += r; // sinon l'argent est dans le tiroir du jour
      } else dette += r;
    }
  });
  let box = 0; // fonds de change pris en caisse, argent des tiroirs clôturés retourné en caisse
  S.journees.forEach((D) => { if (D.fo != null) { box -= D.fo; if (D.f) box += D.cash || 0; } });
  (S.controles || []).forEach((x) => (box += x.ec)); // ajustement de caisse après comptage
  let sv = 0, tp = 0;
  const rows = S.articles.map((a) => {
    const L = (lots[a.id] || []).filter((l) => l.left > 1e-9);
    let q = 0, val = 0;
    L.forEach((l) => { q += l.left; val += l.left * l.u; });
    sv += val;
    const p = profit[a.id] || 0;
    tp += p;
    return { a, q, val, avg: q ? val / q : 0, lots: L, p };
  });
  return { caIn: caNeuf, vt: cash, ca: caNeuf + cash, caisse: caIn + adj + legacy - sp + box - depCaisse, dep, apport, enc, encN, achats, rows, sv, tp, dette, cost };
}

export function dayStats(S, j, c) {
  const vs = S.ventes.filter((v) => v.j === j.id);
  let tot = 0, ben = 0, dett = 0;
  vs.forEach((v) => {
    const r = v.q * v.p;
    tot += r; ben += r - (c.cost[v.id] || 0);
    if (v.mode === "dette" && !v.paid) dett += r;
  });
  const ops = S.ops.filter((o) => o.j === j.id);
  const deps = (S.depenses || []).filter((x) => x.j === j.id);
  return { vs, tot, ben, dett, ops, ach: ops.reduce((a, o) => a + o.m, 0), mv: S.ca.filter((x) => x.j === j.id), deps, dep: deps.reduce((a, x) => a + x.m, 0) };
}

// Recette du jour = argent des marchandises vendues pendant la journée (ventes encaissées),
// plus les dettes d'un jour précédent encaissées aujourd'hui. Le fond de caisse et les achats ne comptent pas.
export function recetteJour(S, J) {
  let ventes = 0, dettes = 0;
  S.ventes.forEach((v) => {
    if (v.mode === "dette" && !v.paid) return;
    const t = v.mode === "dette" ? (v.pd ?? v.d) : v.d, r = v.q * v.p;
    if (!inDay(J, t)) return;
    if (v.mode === "dette" && v.j !== J.id) dettes += r; else ventes += r;
  });
  return { ventes, dettes, total: ventes + dettes };
}
// Argent attendu dans le tiroir : fond de change + recette du jour
// Dépenses payées avec l'argent du tiroir pendant la journée (ex. transport de marchandise)
export const sortiesTiroir = (S, J) => (S.depenses || []).filter((x) => x.src === "tiroir" && x.j === J.id).reduce((a, x) => a + x.m, 0);
export const tiroirJour = (S, J) => (J.fo || 0) + recetteJour(S, J).total - sortiesTiroir(S, J);
