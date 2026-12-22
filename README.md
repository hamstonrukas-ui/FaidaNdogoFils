# Gestion du magasin

Application web simple pour gérer un magasin : articles, caisse, achats, ventes, dettes, stock et clôture quotidienne.

## Utilisation

Ouvrez `index.html` dans un navigateur. Aucune installation n'est nécessaire.

Pour la mettre en ligne avec GitHub Pages : Settings → Pages → choisissez la branche `main` et le dossier `/ (root)`.

## Fonctions

- **Articles** : création des articles.
- **Caisse** : argent mis en caisse, comptage de caisse.
- **Achats** : opérations payées par la caisse ou par un apport externe, puis réception de la marchandise (lots automatiques).
- **Ventes** : vente comptant ou en dette, bénéfice par vente, détail d'un article (vente en crochet).
- **Dettes** : clients à relancer, encaissement.
- **Stock** : quantités, valeur par lot (le plus ancien est vendu en premier), inventaire.
- **Clôture** : rapport du soir, comparaison stock et caisse réels, journée scellée.
- **Résumé** : caisse, chiffre d'affaires, bénéfice, achats, stock, dettes.

## Données

Les données sont enregistrées dans le navigateur de l'appareil (localStorage). Elles ne sont pas partagées entre appareils. Utilisez la sauvegarde de l'onglet Résumé pour les conserver.
