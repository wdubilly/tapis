// Numéro de version obligatoire : si l'appli a changé depuis la dernière version publiée, APP_V (src/config.js) doit avoir augmenté.
// Référence : CACHED_COMMIT_REF (Netlify : dernière publication) ou BASE_REF (GitHub : main avant l'envoi, ou base de la demande de fusion).
// Sans référence (essai en local, nouvelle branche) ou référence introuvable : rien à comparer, on laisse passer.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// fichiers qui changent l'appli (pas la présentation, la doc ni les tests)
export const APP = /^(src\/|views\/|css\/(?!site\.css)|app\.html$|sw\.js$|manifest\.webmanifest$|fonts\/|music\/|gpx\/|ville\/)/;
export const version = text => text.match(/APP_V = '(\d+)\.(\d+)\.(\d+)'/)?.slice(1).map(Number) ?? null;
const newer = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
// verdict : '' si tout va bien, sinon le message d'erreur
export function verdict(changed, before, now) {
  const app = changed.filter(f => APP.test(f));
  if (!app.length || !before) return '';
  if (!now) return 'APP_V introuvable dans src/config.js.';
  if (newer(now, before) > 0) return '';
  return `L'appli a changé (${app.slice(0, 5).join(', ')}${app.length > 5 ? '…' : ''}) mais pas son numéro de version (${before.join('.')}).\n` +
    'Passer au numéro suivant : APP_V et APP_DATE dans src/config.js, le nom du cache dans sw.js, et les nouveautés en tête de NEWS (src/news.js). Voir AGENTS.md, règle 3.';
}

/* lancé en ligne de commande (npm run versioncheck, compris dans npm run check) */
if (process.argv[1]?.endsWith('check-version.mjs')) {
  const base = process.env.BASE_REF || process.env.CACHED_COMMIT_REF || '';
  const git = (...a) => execFileSync('git', a, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore']});
  let changed = null, before = null;
  try { if (/^[0-9a-f]{7,40}$/.test(base) && !/^0+$/.test(base)) { changed = git('diff', '--name-only', base, 'HEAD').split('\n').filter(Boolean); before = version(git('show', base + ':src/config.js')); } }
  catch { changed = null; }
  if (!changed) { console.log('Numéro de version : pas de version de référence, rien à comparer.'); process.exit(0); }
  const msg = verdict(changed, before, version(readFileSync('src/config.js', 'utf8')));
  if (msg) { console.log(msg); process.exit(1); }
  console.log('Numéro de version : à jour.');
}
