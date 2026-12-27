// Nom affiché en haut de l'application : pour le changer, modifiez seulement NOM (et le titre dans index.html)
export const NOM = "FaidaNdogo Fils Business";
export const SOUS_TITRE = "Gestion du magasin";

// Les pages, regroupées pour le menu : [chemin, titre, description, icône]
export const SECTIONS = [
  { titre: "Vendre et acheter", items: [
    ["/ventes", "Ventes", "Vendre un article", "bag"],
    ["/achats", "Achats", "Acheter de la marchandise", "truck"],
    ["/detail", "Détail", "Ouvrir un carton", "split"],
    ["/dettes", "Dettes", "Clients à relancer", "clock"],
  ] },
  { titre: "Argent", items: [
    ["/caisse", "Caisse", "Argent en caisse", "wallet"],
    ["/depenses", "Dépenses", "Transport, salaire, loyer…", "out"],
    ["/cloture", "Clôture", "Fermer la journée", "lock"],
  ] },
  { titre: "Suivi", items: [
    ["/stock", "Stock", "Quantités et lots", "box"],
    ["/articles", "Articles", "Créer, fixer les prix", "list"],
    ["/journees", "Journées", "Historique", "calendar"],
  ] },
  { titre: "Réglages", items: [
    ["/parametres", "Paramètres", "Taux de change", "sliders"],
  ] },
];
