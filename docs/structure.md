# Structure du code

Retour : [README](../README.md) · [Protocoles](protocoles.md) · [Tests](tests.md)

Règle du dépôt : **200 lignes au maximum par fichier**, code comme documentation (`npm run lines`). Seul `package-lock.json`, généré par npm, est exclu.

## Fichiers à la racine

| Fichier | Rôle |
|---|---|
| `index.html` | squelette de la page : en-tête, navigation, boîte de dialogue, `<script type="module" src="src/entry.js">` |
| `css/app.css` | styles |
| `views/*.html` | les cinq écrans (séance, parcours, médias, historique, tapis), chargés au démarrage |
| `sw.js` | service worker : réseau d'abord pour l'appli, cache en secours ; polices en cache |
| `manifest.webmanifest`, `icon-*.png` | appli installable |
| `tools/check-lines.mjs` | vérifie la limite de 200 lignes |

Tout nouveau fichier de `src/` ou de `views/` doit être ajouté à la liste `SHELL` de `sw.js` (un test le vérifie).

## `src/` par thème

| Thème | Modules |
|---|---|
| Démarrage | `entry` (point d'entrée), `main` (`boot`, `start`), `views` (chargement des écrans), `nav` |
| État partagé | `store` (réglages, `ctx`, sauvegardes), `runstate` (séance en cours), `live` (mesures du tapis), `config` |
| Séance | `session` (démarrer, pause, arrêt), `tick` (boucle et coach), `control`, `zone` (zone cardio), `energy` (calories), `snapshot` (reprise après plantage), `record` |
| Parcours | `program`, `courses`, `editor`, `generator`, `gpx`, `plan`, `plans`, `bind-editor` |
| Appareils | `connection`, `ftms`, `proprio`, `sim`, `hrsensor`, `bind-device` |
| Voix et sons | `voice`, `sound`, `music`, `bpm`, `video`, `mediadb`, `mediaview`, `bind-media`, `bind-voice` |
| Historique | `history`, `histview`, `tcx`, `backup` |
| Affichage | `display`, `scene`, `themes`, `dialog`, `log`, `dom`, `format`, `bind-run`, `bind-profile` |

## Principes

- Les modules sont des modules ES natifs : aucun outil de build, les fichiers sont servis tels quels par GitHub Pages.
- L'état partagé vit dans quelques objets (`ctx`, `set`, `run`, `live`) dont on ne remplace jamais la référence, seulement les champs.
- Les écrans HTML sont vides au chargement de la page ; `bind*` branche les boutons une fois les écrans insérés.
