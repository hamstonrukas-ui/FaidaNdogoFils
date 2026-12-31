// Règles de gestion. Chaque action a deux parties :
//  - check...(...) : vérifie et renvoie un message d'erreur (ou null)
//  - apply...(n, ...) : modifie la copie des données "n"
import { calc, dayStats, etagereOf, recetteJour, reserveNote, reserveOf, sortiesTiroir, stockOf, tiroirJour } from "./data.js";
import { fm, qf, uid } from "./format.js";

const NO_DAY = "Commencez d’abord la journée.";
const LOCKED = "Cette écriture appartient à une journée clôturée : elle ne peut plus être modifiée.";

/* ----- Articles ----- */
export function checkArticle(S, f) {
  if (!f.n.trim()) return "Écrivez le nom de l’article.";
  if (S.articles.some((a) => a.n.toLowerCase() === f.n.trim().toLowerCase())) return "Cet article existe déjà.";
  if (f.pv !== "" && f.pv != null && !(parseFloat(f.pv) >= 0)) return "Entrez un prix de vente potentiel valide (0 ou plus), ou laissez le champ vide.";
  return null;
}
export function applyArticle(n, f) {
  const a = { id: uid(), n: f.n.trim(), u: f.u.trim() || "pièce", d: Date.now() };
  if (f.pv !== "" && f.pv != null) a.pv = parseFloat(f.pv); // prix de vente potentiel (le prix réel est saisi à chaque vente)
  n.articles.push(a);
}
// Modifier le prix de vente potentiel d'un article (champ vide = effacer le prix)
export const checkPrice = (v) => (v === "" || parseFloat(v) >= 0 ? null : "Entrez un prix valide (0 ou plus), ou laissez vide pour l’effacer.");
export function applyPrice(n, id, v) {
  const a = n.articles.find((x) => x.id === id);
  if (v === "") delete a.pv; else a.pv = parseFloat(v);
}

/* ----- Ouverture de la journée (fond de change pris dans la caisse) ----- */
const foValue = (fo) => (fo === "" || fo == null ? 0 : parseFloat(fo));
export function checkStart(c, fo) {
  const x = foValue(fo);
  if (!(x >= 0)) return "Entrez un fond de change valide (laissez vide si vous n’en prenez pas).";
  if (x > c.caisse + 1e-9) return `Le fond de change dépasse l’argent en caisse (${fm(c.caisse)}).`;
  return null;
}
export function applyStart(n, fo) {
  if (n.journees.some((j) => !j.f)) return;
  n.journees.push({ id: uid(), o: Date.now(), f: null, co: calc(n).caisse, fo: foValue(fo) });
}

/* ----- Caisse ----- */
export function checkCa(J, f) {
  if (!J) return NO_DAY;
  return parseFloat(f.m) > 0 ? null : "Entrez un montant supérieur à 0.";
}
export const applyCa = (n, J, f) => n.ca.push({ id: uid(), m: parseFloat(f.m), i: f.i.trim(), d: Date.now(), j: J.id });

/* ----- Dépenses : sorties d'argent (transport, salaire, loyer…) ----- */
export const CATEGORIES = ["Transport + restauration", "Transport", "Restauration", "Salaire", "Loyer", "Électricité / eau", "Communication", "Autre"];
// Montant prévu par jour (en FC) : proposé automatiquement quand on choisit le motif, modifiable
export const MONTANT_PREVU = { "Transport + restauration": 5000 };
export function checkDepense(S, c, J, f) {
  if (!J) return NO_DAY;
  const m = parseFloat(f.m);
  if (!(m > 0)) return "Entrez un montant supérieur à 0.";
  if (!f.cat) return "Choisissez le motif de la dépense.";
  if (f.src === "tiroir") {
    if (J.fo == null) return "Cette journée n’a pas de tiroir : payez avec la caisse.";
    const dispo = tiroirJour(S, J);
    if (m > dispo + 1e-9) return `Le tiroir ne contient que ${fm(dispo)}. Réduisez le montant ou payez avec la caisse.`;
  } else if (m > c.caisse + 1e-9) return `La caisse ne contient que ${fm(c.caisse)}. Réduisez le montant ou payez avec le tiroir.`;
  return null;
}
export function applyDepense(n, J, f) {
  (n.depenses = n.depenses || []).push({ id: uid(), m: parseFloat(f.m), cat: f.cat, i: f.i.trim(), src: f.src === "tiroir" ? "tiroir" : "caisse", d: Date.now(), j: J.id });
}

/* ----- Achats ----- */
export function checkOp(c, J, f) {
  if (!J) return NO_DAY;
  const m = parseFloat(f.m);
  if (!(m > 0)) return "Entrez un montant supérieur à 0.";
  if (f.src === "caisse" && m > c.caisse + 1e-9) return `La caisse ne contient que ${fm(c.caisse)}. Réduisez le montant ou ajoutez d’abord de l’argent en caisse.${J.fo != null ? " Les ventes du jour rejoignent la caisse à la clôture." : ""}`;
  return null;
}
export const applyOp = (n, J, f) => n.ops.push({ id: uid(), m: parseFloat(f.m), src: f.src, i: f.i.trim(), status: "en cours", lines: [], d: Date.now(), j: J.id });

export function cleanLines(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!l.a && !l.q && !l.c) continue;
    const q = parseFloat(l.q), c = parseFloat(l.c);
    if (!l.a || !(q > 0) || !(c >= 0)) return { error: `Ligne ${i + 1} : choisissez l’article, la quantité et le coût.` };
    out.push({ a: l.a, q, c });
  }
  if (!out.length) return { error: "Ajoutez au moins un article reçu." };
  return { lines: out };
}
export function checkRecv(S, c, J, op, lines) {
  if (!J) return { error: NO_DAY };
  const r = cleanLines(lines);
  if (r.error) return r;
  const real = r.lines.reduce((a, l) => a + l.c, 0);
  if (op.src === "caisse" && c.caisse + op.m - real < 0) return { error: "Le coût réel dépasse l’argent disponible en caisse." };
  return r;
}
export function applyRecv(n, opId, lines) {
  const o = n.ops.find((x) => x.id === opId);
  o.lines = lines; o.status = "terminée";
  o.d2 = o.d2 || Date.now(); // en cas de correction on garde la date de réception d'origine (ordre des lots)
}

// Corriger une réception faite pendant la journée (ex. prix unitaire saisi à la place du total)
export function checkReopen(J, o) {
  if (!J) return NO_DAY;
  if (o.status !== "terminée") return "Cette opération n’est pas encore réceptionnée.";
  return o.j === J.id ? null : LOCKED;
}
export function applyReopen(n, id) { n.ops.find((x) => x.id === id).status = "en cours"; } // les lignes sont gardées pour être corrigées

/* ----- Ventes ----- */
export function checkVente(S, c, J, f) {
  if (!J) return NO_DAY;
  const q = parseFloat(f.q), p = parseFloat(f.p), st = stockOf(c, f.a).q;
  if (!f.a) return "Choisissez un article en stock.";
  if (!(q > 0) || !(p >= 0) || f.p === "") return "Entrez la quantité et le prix de vente.";
  if (q > st + 1e-9) return `Stock insuffisant : il reste ${qf(st)}.`;
  const et = etagereOf(S, c, f.a);
  if (q > et + 1e-9) return `Il reste ${qf(et)} sur l’étagère. Sortez d’abord du stock détails (page Détail).`;
  if (f.mode === "dette" && !f.client.trim()) return "Écrivez le nom du client qui doit l’argent.";
  return null;
}
export function applyVente(n, J, f) {
  const now = Date.now();
  n.ventes.push({ id: uid(), a: f.a, q: parseFloat(f.q), p: parseFloat(f.p), d: now, dt: now, mode: f.mode, client: f.client.trim(), e: f.e || "", paid: f.mode !== "dette", j: J.id });
}

/* ----- Détail d'un article (vente en crochet) ----- */
export function checkDetail(S, c, J, f) {
  if (!J) return NO_DAY;
  const q = parseFloat(f.q), q2 = parseFloat(f.q2), st = stockOf(c, f.a).q;
  if (!f.a || !(q > 0) || !f.nom.trim() || !(q2 > 0)) return "Choisissez l’article, la quantité ouverte, le nom du nouvel article et la quantité obtenue.";
  if (q > st + 1e-9) return `Stock insuffisant : il reste ${qf(st)}.`;
  const t = S.articles.find((x) => x.n.toLowerCase() === f.nom.trim().toLowerCase());
  if (t && t.id === f.a) return "Le nouvel article doit être différent de l’article ouvert.";
  if (f.et != null && f.et !== "" && !(parseFloat(f.et) >= 0 && parseFloat(f.et) <= q2 + 1e-9)) return `La quantité pour l’étagère doit être entre 0 et ${qf(q2)}.`;
  return null;
}

/* ----- Stock détails : réserve → étagère ----- */
const moveReserve = (n, J, a, q, det = "") => (n.reserves = n.reserves || []).push({ id: uid(), a, q, det, d: Date.now(), j: J?.id });
// Si le stock total devient plus petit que la réserve (article ouvert, vente retrouvée), la réserve est ajustée
export function trimReserve(n, J, det = "") {
  const c = calc(n);
  n.articles.forEach((a) => {
    const extra = reserveNote(n, a.id) - stockOf(c, a.id).q;
    if (extra > 1e-9) moveReserve(n, J, a.id, -extra, det);
  });
}
export function checkSortie(S, c, J, a, q) {
  if (!J) return NO_DAY;
  const x = parseFloat(q), r = reserveOf(S, c, a);
  if (!(x > 0)) return "Entrez la quantité à mettre sur l’étagère.";
  if (x > r + 1e-9) return `Le stock détails ne contient que ${qf(r)}.`;
  return null;
}
export const applySortie = (n, J, a, q) => moveReserve(n, J, a, -parseFloat(q));
export function applyDetail(n, J, f) {
  const nom = f.nom.trim();
  let t = n.articles.find((x) => x.n.toLowerCase() === nom.toLowerCase());
  if (!t) { t = { id: uid(), n: nom, u: f.u.trim() || "pièce", d: Date.now() }; n.articles.push(t); }
  const id = uid(), q2 = parseFloat(f.q2);
  n.details.push({ id, a: f.a, q: parseFloat(f.q), to: t.id, q2, d: Date.now(), j: J.id });
  const garde = f.et == null || f.et === "" ? 0 : q2 - parseFloat(f.et); // champ vide : tout va sur l'étagère
  if (garde > 1e-9) moveReserve(n, J, t.id, garde, id);
  trimReserve(n, J);
}

/* ----- Dettes ----- */
export const checkPay = (J) => (J ? null : "Commencez d’abord la journée pour encaisser.");
export function applyPay(n, id) {
  const v = n.ventes.find((x) => x.id === id);
  v.paid = true; v.pd = Date.now();
}

/* ----- Suppression ----- */
export function checkDel(S, c, J, kind, id) {
  if (kind === "op") {
    const o = S.ops.find((e) => e.id === id);
    return !o || o.status !== "en cours" ? LOCKED : null;
  }
  if (kind === "ctl") {
    const x = (S.controles || []).find((e) => e.id === id);
    if (!x || S.journees.some((j) => j.o > x.d) || (S.controles || []).some((e) => e.d > x.d)) return "Seul le dernier contrôle peut être annulé, avant de commencer une nouvelle journée.";
    return null;
  }
  const L = kind === "res" ? S.reserves || [] : kind === "ca" ? S.ca : kind === "vente" ? S.ventes : kind === "dep" ? S.depenses || [] : S.details;
  const x = L.find((e) => e.id === id);
  if (!x || !J || x.j !== J.id) return LOCKED;
  if (kind === "det") {
    const n = structuredClone(S);
    applyDel(n, kind, id);
    if (reserveNote(n, x.to) < -1e-9) return "Impossible : des unités de ce détail sont déjà sorties du stock détails. Annulez d’abord ces sorties.";
  }
  if (kind === "ca" || kind === "vente") {
    const n = structuredClone(S);
    applyDel(n, kind, id);
    const after = calc(n).caisse;
    if (after < -1e-9 && after < c.caisse) return "Impossible : la caisse deviendrait négative.";
  }
  return null;
}
export function applyDel(n, kind, id) {
  const key = { op: "ops", ca: "ca", vente: "ventes", det: "details", res: "reserves", ctl: "controles", dep: "depenses" }[kind];
  n[key] = n[key].filter((e) => e.id !== id);
  if (kind === "det" || kind === "ctl") n.reserves = (n.reserves || []).filter((x) => x.det !== id);
}

/* ----- Clôture de la journée ----- */
export const initClo = () => ({ step: 1, cnt: {}, pr: {}, cash: "", note: "", chk: false });

// Compare le stock physique compté avec celui du système : une baisse = vente non enregistrée
export function cloCalc(S, c, clo, J) {
  const nw = [], sur = [];
  let tot = 0;
  c.rows.forEach((r) => {
    const e = r.q - parseFloat(clo.cnt[r.a.id]);
    if (e > 1e-9) {
      const lp = S.ventes.filter((v) => v.a === r.a.id && v.mode !== "perte").slice(-1)[0];
      const raw = clo.pr[r.a.id] != null ? clo.pr[r.a.id] : lp ? String(lp.p) : r.a.pv != null ? String(r.a.pv) : ""; // dernier prix réel, sinon prix potentiel
      const p = parseFloat(raw);
      nw.push({ r, id: r.a.id, q: e, p, raw });
      tot += e * (p || 0);
    } else if (e < -1e-9) sur.push({ r, q: -e });
  });
  const base = recetteJour(S, J);
  const fo = J.fo || 0, sorties = sortiesTiroir(S, J);
  return { nw, sur, base, fo, sorties, nwTot: tot, exp: fo + base.total + tot - sorties };
}
export function checkCloNext(c, clo) {
  const m = c.rows.filter((r) => { const v = clo.cnt[r.a.id]; return v == null || v === "" || !(parseFloat(v) >= 0); }).length;
  return m ? `Comptez les ${m} article(s) restant(s) : chaque article doit avoir un stock physique (0 si vide).` : null;
}
export function checkCloCheck(k, clo) {
  if (clo.cash === "" || !(parseFloat(clo.cash) >= 0)) return "Entrez l’argent physique compté en caisse.";
  if (k.nw.some((x) => !(x.p >= 0))) return "Entrez le prix de vente de chaque article vendu.";
  return null;
}
export function checkSeal(J, k, clo) {
  if (!J) return "Aucune journée ouverte.";
  return checkCloCheck(k, clo) || (clo.note.trim() ? null : "Écrivez la conclusion de la journée.");
}
export function applySeal(n, J, k, clo) {
  const cash = parseFloat(clo.cash), b = Date.now();
  let i = 0;
  k.nw.forEach((x) => n.ventes.push({ id: uid(), a: x.id, q: x.q, p: x.p, d: b + i++, dt: b, mode: "cash", paid: true, client: "Clôture", j: J.id }));
  const Jn = n.journees.find((j) => j.id === J.id), drawer = Jn.fo != null;
  // avec un tiroir : fond de change + recette attendus ; tout l'argent compté retourne en caisse (sans ajustement)
  const exp = (drawer ? Jn.fo : 0) + recetteJour(n, Jn).total - (drawer ? sortiesTiroir(n, Jn) : 0), ec = cash - exp;
  if (!drawer && Math.abs(ec) >= 0.005) n.ca.push({ id: uid(), m: ec, i: "Écart de clôture", adj: true, d: b + i++, j: J.id });
  trimReserve(n, J);
  const s = dayStats(n, Jn, calc(n)), st = {};
  Object.keys(clo.cnt).forEach((a) => (st[a] = parseFloat(clo.cnt[a])));
  Object.assign(Jn, { f: b + i + 1, tot: s.tot, ach: s.ach, ben: s.ben, exp, cash, ec, note: clo.note.trim(), stock: st });
}

/* ----- Paramètres : taux de change (1 USD = ... FC) ----- */
export const checkRate = (v) => (parseFloat(v) > 0 ? null : "Entrez un taux supérieur à 0 (nombre de FC pour 1 USD).");
export const applyRate = (n, v) => { n.params = { id: (n.params && n.params.id) || uid(), taux: parseFloat(v), d: Date.now() }; };
