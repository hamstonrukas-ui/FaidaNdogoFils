// Classement des articles : « gros » (achetés) et « détail » (obtenus en ouvrant un autre article), avec recherche.
export const GROUPES = [["gros", "Articles en gros", "Prix potentiel"], ["detail", "Articles en détail", "Prix potentiel"]];

const simple = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const chercher = (rows, q) => rows.filter((r) => simple(r.a.n).includes(simple(q)));

export function grouper(S, rows) {
  const det = new Set(S.details.map((d) => d.to));
  return { gros: rows.filter((r) => !det.has(r.a.id)), detail: rows.filter((r) => det.has(r.a.id)) };
}
