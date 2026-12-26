// Devise principale : le franc congolais (FC). Le dollar (USD) est calculé avec le taux des paramètres.
export const fm = (n) => (Math.round(n * 100) / 100).toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " FC";
export const usdText = (n, taux) => (n / taux).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " $";
// Convertit un montant saisi en dollars vers des francs (les montants sont toujours enregistrés en FC)
export const toFcStr = (s, cur, taux) => (cur === "USD" && s !== "" ? String(parseFloat(s) * taux) : s);
export const qf = (n) => (Math.round(n * 1000) / 1000).toLocaleString("fr-FR");
export const dt = (d) => new Date(d).toLocaleDateString("fr-FR");
export const hm = (d) => new Date(d).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
export const dl = (d) =>
  new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
export const uid = () =>
  globalThis.crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
// Change la devise d'un montant en cours de saisie (ex. 5000 FC -> 2,12 $) pour ne pas retaper le nombre
export const convText = (v, from, to, taux) => {
  if (v === "" || from === to || !(taux > 0)) return v;
  const fc = parseFloat(toFcStr(v, from, taux));
  if (Number.isNaN(fc)) return v;
  return to === "USD" ? String(Math.round((fc / taux) * 100) / 100) : String(Math.round(fc));
};
