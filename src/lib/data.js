// Calculs : caisse, stock par lots (le plus ancien vendu en premier), bénéfice, statistiques d'une journée
export const emptyS = () => ({ articles: [], ca: [], ops: [], ventes: [], details: [], journees: [] });
export const openDay = (S) => S.journees.find((j) => !j.f) || null;
export const lastClosed = (S) => S.journees.filter((j) => j.f).sort((a, b) => b.f - a.f)[0] || null;
export const art = (S, id) => S.articles.find((a) => a.id === id);
export const stockOf = (c, id) => c.rows.find((x) => x.a.id === id) || { q: 0, avg: 0 };
export const canDel = (J, x) => !!J && x.j === J.id;
export const isStale = (J) => !!J && new Date(J.o).toDateString() !== new Date().toDateString();
export function dueCount(S) {
  const t = new Date().setHours(23, 59, 59, 999);
  return S.ventes.filter((v) => v.mode === "dette" && !v.paid && v.e && new Date(v.e).getTime() <= t).length;
}

export function calc(S) {
  const ev = [], lots = {}, profit = {}, cost = {}, n = {};
  let caIn = 0, adj = 0, sp = 0, apport = 0, enc = 0, encN = 0, achats = 0, cash = 0, dette = 0;
  S.ca.forEach((x) => { if (x.adj) adj += x.m; else caIn += x.m; });
  S.ops.forEach((o) => {
    if (o.src === "apport") apport += o.m;
    if (o.status === "en cours") { enc += o.m; encN++; if (o.src === "caisse") sp += o.m; }
    else {
      let real = 0;
      o.lines.forEach((l) => { real += l.c; ev.push({ t: o.d2 || o.d, k: "lot", a: l.a, q: l.q, c: l.c }); });
      achats += real;
      if (o.src === "caisse") sp += real;
    }
  });
  S.details.forEach((d) => ev.push({ t: d.d, k: "det", d }));
  S.ventes.forEach((v) => ev.push({ t: v.d, k: "vte", v }));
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
    else {
      const v = e.v, c2 = take(v.a, v.q), r = v.q * v.p;
      cost[v.id] = c2;
      profit[v.a] = (profit[v.a] || 0) + r - c2;
      if (v.mode !== "dette" || v.paid) cash += r; else dette += r;
    }
  });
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
  return { caIn, vt: cash, ca: caIn + cash, caisse: caIn + adj + cash - sp, apport, enc, encN, achats, rows, sv, tp, dette, cost };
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
  return { vs, tot, ben, dett, ops, ach: ops.reduce((a, o) => a + o.m, 0), mv: S.ca.filter((x) => x.j === j.id) };
}
