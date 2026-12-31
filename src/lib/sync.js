// Enregistrement dans les tables Supabase : on compare l'état de l'application avec la dernière version
// enregistrée, puis on envoie seulement les lignes ajoutées, modifiées ou supprimées (et on les note au journal).
import { emptyS } from "./data.js";

export const ORDER = ["articles", "journees", "caisse_mouvements", "depenses", "operations", "operation_lignes", "ventes", "details", "journee_lignes", "parametres", "objectifs", "reserves", "controles"];
const KEYS = { articles: ["id"], journees: ["id"], caisse_mouvements: ["id"], depenses: ["id"], operations: ["id"], operation_lignes: ["operation_id", "rang"], ventes: ["id"], details: ["id"], journee_lignes: ["journee_id", "article_id"], parametres: ["id"], objectifs: ["id"], reserves: ["id"], controles: ["id"] };
const ORD = { articles: ["cree_le", "id"], journees: ["ouvert_le", "id"], caisse_mouvements: ["cree_le", "id"], depenses: ["cree_le", "id"], operations: ["cree_le", "id"], operation_lignes: ["operation_id", "rang"], ventes: ["cree_le", "id"], details: ["cree_le", "id"], journee_lignes: ["journee_id", "article_id"], parametres: ["maj_le", "id"], objectifs: ["annee", "periode", "id"], reserves: ["cree_le", "id"], controles: ["cree_le", "id"] };

// Les tables de l'application commencent par "mg_" pour ne jamais entrer en conflit avec d'autres tables du projet
const TBL = (t) => "mg_" + t;
const iso = (ms) => new Date(ms).toISOString();
const R = (x) => Math.round((+x || 0) * 1e4) / 1e4;
const N = (x) => (x == null ? null : R(x));
const keyOf = (t, r) => KEYS[t].map((k) => r[k]).join("|");

export function toRows(D) {
  const T = {};
  ORDER.forEach((t) => (T[t] = []));
  D.articles.forEach((a, i) => T.articles.push({ id: a.id, nom: a.n, unite: a.u || "pièce", prix_vente: N(a.pv), cree_le: iso(a.d || i + 1) }));
  D.journees.forEach((j) => {
    T.journees.push({ id: j.id, ouvert_le: iso(j.o), ferme_le: j.f ? iso(j.f) : null, caisse_ouverture: R(j.co), fond_change: N(j.fo), total_ventes: N(j.tot), achats: N(j.ach), benefice: N(j.ben), attendu: N(j.exp), compte: N(j.cash), ecart: N(j.ec), conclusion: j.note || "" });
    Object.keys(j.stock || {}).forEach((a) => T.journee_lignes.push({ journee_id: j.id, article_id: a, quantite: R(j.stock[a]) }));
  });
  D.ca.forEach((x) => T.caisse_mouvements.push({ id: x.id, journee_id: x.j || null, montant: R(x.m), infos: x.i || "", ajustement: !!x.adj, cree_le: iso(x.d) }));
  D.ops.forEach((o) => {
    T.operations.push({ id: o.id, journee_id: o.j || null, source: o.src, montant: R(o.m), infos: o.i || "", statut: o.status, cree_le: iso(o.d), recu_le: o.d2 ? iso(o.d2) : null });
    (o.lines || []).forEach((l, i) => T.operation_lignes.push({ operation_id: o.id, rang: i, article_id: l.a, quantite: R(l.q), cout: R(l.c) }));
  });
  D.ventes.forEach((v) => T.ventes.push({ id: v.id, journee_id: v.j || null, article_id: v.a, quantite: R(v.q), prix_unitaire: R(v.p), mode: v.mode || "cash", client: v.client || "", echeance: v.e || null, paye: v.mode === "dette" ? !!v.paid : true, paye_le: v.pd ? iso(v.pd) : null, date_vente: iso(v.dt || v.d), cree_le: iso(v.d) }));
  D.details.forEach((d) => T.details.push({ id: d.id, journee_id: d.j || null, article_source: d.a, quantite: R(d.q), article_cible: d.to, quantite_obtenue: R(d.q2), cree_le: iso(d.d) }));
  (D.depenses || []).forEach((x) => T.depenses.push({ id: x.id, journee_id: x.j || null, montant: R(x.m), categorie: x.cat || "", motif: x.i || "", source: x.src === "tiroir" ? "tiroir" : "caisse", cree_le: iso(x.d) }));
  (D.objectifs || []).forEach((x) => T.objectifs.push({ id: x.id, annee: x.a, type: x.t, periode: x.p, objectif: x.o || "", strategie: x.s || "", cible: N(x.c), maj_le: iso(x.d || 0) }));
  (D.reserves || []).forEach((x) => T.reserves.push({ id: x.id, journee_id: x.j || null, article_id: x.a, quantite: R(x.q), detail_id: x.det || "", cree_le: iso(x.d) }));
  (D.controles || []).forEach((x) => T.controles.push({ id: x.id, attendu: R(x.exp), compte: R(x.cash), ecart: R(x.ec), conclusion: x.note || "", lignes: x.lines.map((l) => ({ a: l.a, sys: R(l.sys), cnt: R(l.cnt), u: R(l.u) })), cree_le: iso(x.d) }));
  if (D.params && D.params.taux > 0) T.parametres.push({ id: D.params.id, taux: R(D.params.taux), maj_le: iso(D.params.d || Date.now()) });
  return T;
}

export function fromRows(T) {
  const ms = (x) => Date.parse(x), nz = (x) => (x == null ? null : Number(x)), ln = {}, sk = {};
  T.operation_lignes.forEach((l) => (ln[l.operation_id] = ln[l.operation_id] || []).push({ rang: l.rang, a: l.article_id, q: Number(l.quantite), c: Number(l.cout) }));
  T.journee_lignes.forEach((l) => ((sk[l.journee_id] = sk[l.journee_id] || {})[l.article_id] = Number(l.quantite)));
  const tag = (o, r) => { if (r.journee_id) o.j = r.journee_id; return o; };
  return {
    articles: T.articles.map((a) => { const o = { id: a.id, n: a.nom, u: a.unite, d: ms(a.cree_le) }; if (a.prix_vente != null) o.pv = Number(a.prix_vente); return o; }),
    journees: T.journees.map((j) => {
      const o = { id: j.id, o: ms(j.ouvert_le), f: j.ferme_le ? ms(j.ferme_le) : null, co: Number(j.caisse_ouverture) };
      if (j.fond_change != null) o.fo = Number(j.fond_change);
      if (j.ferme_le) Object.assign(o, { tot: nz(j.total_ventes), ach: nz(j.achats), ben: nz(j.benefice), exp: nz(j.attendu), cash: nz(j.compte), ec: nz(j.ecart), note: j.conclusion || "", stock: sk[j.id] || {} });
      return o;
    }),
    ca: T.caisse_mouvements.map((x) => { const o = tag({ id: x.id, m: Number(x.montant), i: x.infos || "", d: ms(x.cree_le) }, x); if (x.ajustement) o.adj = true; return o; }),
    ops: T.operations.map((o) => {
      const r = tag({ id: o.id, m: Number(o.montant), src: o.source, i: o.infos || "", status: o.statut, d: ms(o.cree_le), lines: (ln[o.id] || []).sort((x, y) => x.rang - y.rang).map((l) => ({ a: l.a, q: l.q, c: l.c })) }, o);
      if (o.recu_le) r.d2 = ms(o.recu_le);
      return r;
    }),
    ventes: T.ventes.map((v) => { const r = tag({ id: v.id, a: v.article_id, q: Number(v.quantite), p: Number(v.prix_unitaire), d: ms(v.cree_le), dt: ms(v.date_vente), mode: v.mode, client: v.client || "", e: v.echeance || "", paid: !!v.paye }, v); if (v.paye_le) r.pd = ms(v.paye_le); return r; }),
    details: T.details.map((d) => tag({ id: d.id, a: d.article_source, q: Number(d.quantite), to: d.article_cible, q2: Number(d.quantite_obtenue), d: ms(d.cree_le) }, d)),
    depenses: T.depenses.map((x) => tag({ id: x.id, m: Number(x.montant), cat: x.categorie || "", i: x.motif || "", src: x.source, d: ms(x.cree_le) }, x)),
    objectifs: T.objectifs.map((x) => { const o = { id: x.id, a: x.annee, t: x.type, p: x.periode, o: x.objectif || "", s: x.strategie || "", d: ms(x.maj_le) }; if (x.cible != null) o.c = Number(x.cible); return o; }),
    reserves: T.reserves.map((x) => tag({ id: x.id, a: x.article_id, q: Number(x.quantite), det: x.detail_id || "", d: ms(x.cree_le) }, x)),
    controles: T.controles.map((x) => ({ id: x.id, d: ms(x.cree_le), note: x.conclusion || "", exp: Number(x.attendu), cash: Number(x.compte), ec: Number(x.ecart), lines: x.lignes || [] })),
    params: (() => { const p = T.parametres[T.parametres.length - 1]; return p ? { id: p.id, taux: Number(p.taux), d: ms(p.maj_le) } : { id: null, taux: null, d: null }; })(),
  };
}

export function index(T) {
  const m = {};
  ORDER.forEach((t) => { m[t] = {}; T[t].forEach((r) => (m[t][keyOf(t, r)] = r)); });
  return m;
}

async function fetchAll(sb, t) {
  let out = [], from = 0;
  for (;;) {
    let q = sb.from(TBL(t)).select("*");
    ORD[t].forEach((c) => (q = q.order(c)));
    const r = await q.range(from, from + 999);
    if (r.error) throw r.error;
    out = out.concat(r.data);
    if (r.data.length < 1000) return out;
    from += 1000;
  }
}

export async function loadAll(sb) {
  const T = {};
  for (const t of ORDER) T[t] = await fetchAll(sb, t);
  const S = fromRows(T);
  return { S, snap: index(toRows(S)) };
}

async function bulk(arr, n, fn) {
  for (let i = 0; i < arr.length; i += n) {
    const e = await fn(arr.slice(i, i + n));
    if (e) throw e;
  }
}

// Compare l'état de l'application avec la dernière version enregistrée : lignes à ajouter, modifier, supprimer
export function diffRows(snap, S) {
  const cur = index(toRows(S)), ups = {}, dels = {}, log = [];
  ORDER.forEach((t) => {
    ups[t] = []; dels[t] = [];
    Object.keys(cur[t]).forEach((k) => {
      const r = cur[t][k], o = snap[t][k];
      if (!o) { ups[t].push(r); log.push({ table_name: t, action: "ajout", ligne_id: k, donnees: r }); }
      else if (JSON.stringify(o) !== JSON.stringify(r)) { ups[t].push(r); log.push({ table_name: t, action: "modification", ligne_id: k, donnees: r }); }
    });
    Object.keys(snap[t]).forEach((k) => {
      if (!cur[t][k]) { dels[t].push(snap[t][k]); log.push({ table_name: t, action: "suppression", ligne_id: k, donnees: snap[t][k] }); }
    });
  });
  return { cur, ups, dels, log };
}
export const countPending = (snap, S) => (snap ? diffRows(snap, S).log.length : 0);

export async function flushDiff(sb, snap, S) {
  const { cur, ups, dels, log } = diffRows(snap, S);
  if (!log.length) return { snap: cur, logError: "" };
  for (const t of ORDER) {
    await bulk(ups[t], 500, async (rows) => (await sb.from(TBL(t)).upsert(rows, { onConflict: KEYS[t].join(",") })).error);
  }
  for (const t of [...ORDER].reverse()) {
    if (!dels[t].length) continue;
    if (KEYS[t].length === 1) await bulk(dels[t], 100, async (rows) => (await sb.from(TBL(t)).delete().in("id", rows.map((r) => r.id))).error);
    else for (const r of dels[t]) {
      let q = sb.from(TBL(t)).delete();
      KEYS[t].forEach((k) => (q = q.eq(k, r[k])));
      const e = (await q).error;
      if (e) throw e;
    }
  }
  let logError = "";
  try { await bulk(log, 500, async (rows) => (await sb.from("mg_journal").insert(rows)).error); }
  catch (e) { logError = e.message || String(e); }
  return { snap: cur, logError };
}

export { emptyS };
