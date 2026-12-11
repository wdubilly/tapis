# Tests et couverture

Retour : [README](../README.md) · [Structure du code](structure.md) · [Protocoles](protocoles.md)

## Lancer

```
npm install        # une seule fois
npm test           # tests unitaires (node:test, aucun navigateur)
npm run coverage   # tests + vérification de 100 % + rapport lcov
npm run lines      # 200 lignes maximum par fichier
```

Prérequis : Node 20 ou plus récent. Les seuls outils installés sont `c8` (couverture).

## Couverture

`npm run coverage` échoue si l'une des quatre mesures (lignes, branches, fonctions, instructions) est sous **100 %** sur `src/**/*.js` et `sw.js`. Les fichiers jamais exécutés comptent aussi (`all: true`). Aucune exclusion `c8 ignore` n'est utilisée.

Rapports produits dans `coverage/` (non versionné) :

- `coverage/lcov.info` : format lcov, pour Codecov, Coveralls, l'extension « Coverage Gutters »…
- `coverage/lcov-report/index.html` : version lisible dans un navigateur.

Configuration : `.c8rc.json`.

## Comment les tests fonctionnent

Il n'y a pas de navigateur : `test/helpers/` en simule un.

| Fichier | Simule |
|---|---|
| `dom.js` | éléments de page créés à la demande, document, écouteurs |
| `env.js` | installe tout dans l'environnement global (`installEnv`) |
| `bt.js`, `devs.js` | Bluetooth : appareils, services, caractéristiques |
| `media.js` | audio, synthèse vocale, IndexedDB |
| `xml.js` | analyseur XML minimal pour les fichiers GPX |
| `setup.js`, `reset.js`, `preload.js` | préparation, remise à zéro, horloge simulée |
| `prog.js` | parcours de test et démarrage d'une séance |

Les minuteries (`setTimeout`, `setInterval`, `Date`) sont simulées : `tick(ms)` avance le temps, `await flush()` laisse passer les suites asynchrones.

## Écrire un test

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { setup, done } from './helpers/setup.js';

test('exemple', async () => {
  const e = await setup();          // faux navigateur propre
  e.el('monbouton').onclick();      // éléments par identifiant
  assert.equal(e.el('monchamp').textContent, 'attendu');
  done();                           // remet tout à zéro
});
```

Les fichiers de test comptent dans la limite de 200 lignes : découper par thème (`bind-editor.test.js`, `bind-editor2.test.js`).
