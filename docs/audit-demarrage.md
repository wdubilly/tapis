# Audit de démarrage (phase 1 du plan)

Mesure du 2026-12-15, avant tout changement. Version locale assemblée par `npm run build` et servie en HTTP sur le port 8099 par un petit serveur
qui imite Netlify (compression, redirection `/app`). Ce n'est **pas** la version publiée : l'accès au site en ligne est bloqué depuis
l'espace de travail, donc les chiffres sont à reprendre sur le site réel quand c'est possible.

## Commande

```
npm run build && npx lighthouse http://localhost:8099/<page> --form-factor=mobile \
  --only-categories=performance,accessibility,best-practices,seo --chrome-flags="--headless=new --no-sandbox"
```

Mobile, réseau et processeur simulés par défaut de Lighthouse (4G lente, processeur ralenti ×4).

## Résultats

| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT | Poids |
|---|---|---|---|---|---|---|---|---|
| `/` | 100 | 100 | 96 | 100 | 1,0 s | 0 | 30 ms | 119 Kio |
| `/en/` | 100 | 100 | 96 | 100 | 0,8 s | 0 | 30 ms | 119 Kio |
| `/app` | 98 | 100 | 96 | 100 | 2,5 s | 0 | 10 ms | 203 Kio |
| `/contact.html` | 100 | 100 | 100 | 100 | 0,8 s | 0 | 0 ms | 9 Kio |

## Ce que ça dit

- Le site est déjà au plafond sur les quatre catégories. Il n'y a **pas de chantier de performance** à ouvrir.
- « Bonnes pratiques » 96 : une seule erreur de console, le chargement de `cloud.umami.is` refusé par l'espace de travail
  (`ERR_TUNNEL_CONNECTION_FAILED`). Ce n'est pas un défaut du site : à confirmer en ligne.
- `/app` : LCP de 2,5 s (le seul point sous 100) ; le poids reste faible (203 Kio) et le défaut vient du temps de démarrage du code.
- Constat par lecture du code : images avec dimensions, texte alternatif et chargement différé ; JSON-LD sur les trois pages principales ;
  `hreflang` FR/EN présents. Écart : `sitemap.xml` ne liste pas les pages légales (`legal.html`, `en/legal.html`) et n'a pas de `lastmod`.

## À mesurer ailleurs

Ce que Lighthouse ne dit pas : indexation réelle (Search Console), vitesse sur un vrai téléphone, accessibilité au lecteur d'écran,
résultat de recherche enrichi (test des résultats enrichis de Google), Core Web Vitals de terrain.
