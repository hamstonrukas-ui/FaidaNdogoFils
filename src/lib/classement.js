// Classement des articles : gros (sac, carton…) d'abord, détail (sachet, pièce…) ensuite.
// Un article est « en détail » dès qu'il a été obtenu en ouvrant un autre article (page Détail) ; tous les autres sont « en gros ».
export const GROUPES = [["gros", "Articles en gros", "Prix de gros"], ["detail", "Articles en détail", "Prix de détail"]];

export const typeOf = (S, a) => ((S.details || []).some((d) => d.to === a.id) ? "detail" : "gros");

// Répartit les lignes de stock (c.rows) entre gros et détail, classées par nom
export function grouper(S, rows) {
  const tri = (x, y) => x.a.n.localeCompare(y.a.n, "fr");
  return {
    gros: rows.filter((r) => typeOf(S, r.a) === "gros").sort(tri),
    detail: rows.filter((r) => typeOf(S, r.a) === "detail").sort(tri),
  };
}
