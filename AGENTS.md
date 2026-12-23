# Treadtrek (ex « Mon tapis ») — guide pour agents

Appli web statique (modules ES natifs, aucune compilation pour développer et tester) qui pilote un tapis de marche en Bluetooth. Publiée par Netlify depuis `main` : seule la version en ligne est assemblée (`npm run build` → `dist/`, voir `tools/build.mjs`). Utilisateur francophone : réponses, messages d'interface et commits en français.

## Commandes

```
npm install        # une fois (c8)
npm test           # tests unitaires (node:test, sans navigateur)
npm run coverage   # tests + 100 % obligatoire + coverage/lcov.info
npm run lines      # 200 lignes maximum par fichier
npm run audit      # failles connues des dépendances (npm audit) : aucune tolérée
npm run versioncheck # appli modifiée depuis la dernière version publiée → APP_V doit avoir augmenté
npm run check      # les quatre vérifications ci-dessus (audit, coverage, lines, versioncheck)
npm run build      # version en ligne dans dist/ (modules et feuilles regroupés), comme sur Netlify
```

Avant de rendre un travail : `npm run check` doit passer. Netlify le relance avant chaque publication (`netlify.toml`) : s'il échoue, rien n'est mis en ligne. GitHub le relance aussi à chaque envoi et chaque lundi (`.github/workflows/verifications.yml`) : résultat visible sur chaque commit (`gh run list`). Si une faille vient d'une sous-dépendance sans version saine de l'outil, la corriger par `overrides` dans `package.json`.

Bibliothèques chargées depuis un CDN (MapLibre dans `src/mapview.js`) : version exacte et empreinte `integrity` (SRI), à recalculer à chaque changement de version.

## Règles non négociables

1. **200 lignes maximum par fichier** (code, tests, docs). Seul `package-lock.json` est exclu. Trop long : découper.
2. **Couverture 100 %** (lignes, branches, fonctions, instructions) sur `src/` et `sw.js`. Pas de `c8 ignore` : si une branche est inatteignable, simplifier le code.
3. **Nouveau fichier dans `src/` ou `views/`** : l'ajouter à `SHELL` dans `sw.js` (un test le vérifie), et, si l'appli change, passer au numéro de version suivant : `APP_V` et `APP_DATE` dans `src/config.js`, repris dans le nom du cache de `sw.js` (`tapis-v1.0.1`…), et ajouter ses nouveautés en tête de `NEWS` (`src/news.js`, encadré « Quoi de neuf » ; il garde les dix dernières versions, descendre la plus ancienne dans `src/news-old.js`), traduites dans `src/lang/en-news.js` (les autres langues les affichent en anglais tant qu'elles ne sont pas traduites à la fin de leur dernier dictionnaire, `de-3.js`, `ja-2.js`…). Numéros sur 3 chiffres (1.1.12 → 1.1.13 pour un correctif ou un petit ajout). Imposé : `npm run versioncheck` (dans `npm run check`, donc sur GitHub et Netlify) refuse une appli modifiée sans nouveau numéro.
4. Ne jamais remplacer la référence d'un objet partagé (`ctx`, `set`, `run`, `live`) : modifier ses champs.
5. Travailler sur une branche, jamais directement sur `main`. Demander avant de fusionner dans `main` (déploiement).
6. Sécurité : le tapis ne redémarre jamais tout seul après une coupure (voir `src/connection.js`).

## Où lire pour quelle tâche

| Tâche | Lire |
|---|---|
| Comprendre l'organisation | [docs/structure.md](docs/structure.md) |
| Protocole Bluetooth, clés de stockage, formules | [docs/protocoles.md](docs/protocoles.md) |
| Écrire ou lancer des tests, faux navigateur | [docs/tests.md](docs/tests.md) |
| Fonctionnalités vues par l'utilisateur | [README.md](README.md) |
| Ce qui reste à faire (demandes en attente) | [docs/a-faire.md](docs/a-faire.md) |
| Tous les documents | [docs/index.md](docs/index.md) |

## Pièges connus

- Les écrans HTML (`views/*.html`) sont chargés après le démarrage : tout `bind*` s'appelle après `loadViews()` (voir `src/main.js`).
- `logEl()` est une fonction (l'élément n'existe pas au chargement du module).
- Les écrans pas encore ouverts sont **hors de la page** (`parkViews`) : utiliser `$(id)`, jamais `document.querySelector` sur leur contenu. Le faux navigateur des tests ne le voit pas : vérifier dans un vrai navigateur.
- Les tests simulent les minuteries : `tick(ms)` avance le temps, `await flush()` laisse passer les suites asynchrones.
- Le protocole propriétaire `0xFFF0` est expérimental ; FTMS est prioritaire.
