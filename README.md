# Calendrier de l'Avent personnalisé

Un petit site statique (HTML/CSS/JS, aucune dépendance, aucun outil de build) :
24 portes, une par jour du 1er au 24 décembre, chacune révélant un message et une image.

## Personnaliser

1. Ouvre **`data.js`** : c'est le seul fichier à modifier.
   - `CONFIG` : titre, sous-titre, année, mode (`strict` ou `libre`), ordre mélangé ou non.
   - `JOURS` : un titre, un message et une image pour chaque jour.
2. Dépose tes images dans le dossier **`images/`** (`jour-01.jpg`, `jour-02.jpg`, …)
   ou change le chemin dans `data.js`. Si une image est absente, seul le texte s'affiche.

Conseil : redimensionne tes photos (≈ 1200 px de large max) pour que le site reste rapide sur mobile.

## Tester en local

Ouvre simplement `index.html` dans ton navigateur (double-clic).

- Pour simuler une date : `index.html?date=2026-12-12`
- Pour tout ouvrir d'un coup pendant tes essais : mets `mode: "libre"` dans `data.js`
  (pense à remettre `"strict"` ensuite).

Les portes ouvertes sont mémorisées dans le navigateur (localStorage). Pour repartir de zéro,
efface les données du site ou utilise une fenêtre de navigation privée.

## Publier avec GitHub Pages

1. Place ces fichiers à la racine de ton dépôt, puis `git add . && git commit -m "Calendrier de l'Avent" && git push`.
2. Sur GitHub : **Settings → Pages → Build and deployment**,
   source « Deploy from a branch », branche `main`, dossier `/ (root)`.
3. Après une minute environ, le site est en ligne sur `https://<ton-pseudo>.github.io/<ton-repo>/`.

Avec GitLab : ajoute un fichier `.gitlab-ci.yml` de type Pages ; avec Netlify ou Cloudflare Pages,
il suffit de relier le dépôt, sans commande de build.

## Bon à savoir

- Le déverrouillage se base sur la date de l'appareil du visiteur. C'est suffisant pour un cadeau,
  mais ce n'est pas une protection : les messages sont présents dans `data.js`,
  et le paramètre `?date=` permet de tricher. Si tu veux garder la surprise totale,
  ajoute les messages au fur et à mesure (un commit par jour) plutôt que tout d'un coup.
- Un dépôt public rend les images et messages accessibles à tout le monde.
  Pour un contenu très personnel, utilise un dépôt privé avec un hébergement qui le permet.
