// Réglages › Tapis et sécurité › Test de compatibilité de mon tapis : lance le diagnostic (lecture seule, diag.js), affiche le bilan et l'envoie au développeur
// par le formulaire Netlify « diagnostic » (déclaré dans app.html). Le tapis ne démarre pas et ne change ni de vitesse ni de pente.
import { connect } from './connection.js';
import { VERDICTS, checks, diagnose, report } from './diag.js';
import { $ } from './dom.js';
import { browserHelp } from './browser-help.js';
import { esc } from './format.js';
import { t } from './i18n.js';
import { run } from './runstate.js';
import { ctx, saveSet, set } from './store.js';

export function bindDiag() {
  $('bdiag').onclick = () => runDiag();
  $('bdiagsend').onclick = () => sendDiag();
  // envoi automatique du rapport réduit d'un nouveau tapis : actif sauf si décoché
  $('ldiagauto').checked = set.diagauto !== false; $('ldiagauto').onchange = e => { set.diagauto = e.target.checked; saveSet(); };
}
/** Le diagnostic : connexion d'abord si aucun tapis n'est relié (choix de l'appareil, comme l'onglet Tapis), puis le bilan. */
export async function runDiag(wait) {
  if (run.on) { $('diagst').textContent = t('Termine d\'abord la séance en cours.'); return; }
  // sans Bluetooth, le navigateur est en cause et non le tapis : on l'explique, sans bilan « incomplet » ni rapport
  if (!navigator.bluetooth) { $('diagst').textContent = t('Ce navigateur ne gère pas le Bluetooth : le tapis ne peut pas être testé ici.'); $('diagres').hidden = true; browserHelp(); return; }
  $('bdiag').disabled = true;
  if (!ctx.dev) { $('diagst').textContent = t('Choisis ton tapis dans la liste…'); await connect(); }
  $('diagst').textContent = t('Écoute des données du tapis pendant quelques secondes. Le tapis ne bouge pas.');
  ctx.diagRun = true; const c = await diagnose(wait); ctx.diagRun = false;
  showResult(c);
}
/** Le bilan d'un test dans la carte des réglages (lancé ici, ou tout seul au premier contact avec un tapis). */
export function showResult(c) {
  ctx.diagReport = report(c);
  $('diagsendrow').hidden = c.verdict === 'incomplet';   // un test qui n'a rien mesuré n'apprend rien : pas d'envoi
  $('diagverdict').textContent = t(VERDICTS[c.verdict]); $('diagverdict').className = 'diagv ' + c.verdict;
  $('diaglist').innerHTML = checks(c).map(([m, l]) => '<li><b>' + m + '</b>' + esc(l) + '</li>').join('');
  $('diagtech').textContent = ctx.diagReport; $('diagsent').textContent = '';
  $('diagres').hidden = false; $('bdiag').disabled = false; $('diagst').textContent = '';
}
/** L'envoi du rapport au formulaire Netlify ; l'e-mail n'y est que s'il a été saisi. Un rapport réduit passé en argument part sans e-mail. */
export async function sendDiag(post = fetch, anon) {
  const fields = {'form-name': 'diagnostic', rapport: anon || ctx.diagReport || '', email: anon ? '' : $('diagmail').value.trim()};
  $('bdiagsend').disabled = true; let ok = false;
  try {
    const r = await post('/', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams(fields).toString()});
    if (!r.ok) throw new Error(String(r.status));
    $('diagsent').textContent = t('Rapport envoyé, merci !'); ok = true;
  } catch { $('diagsent').textContent = t('L\'envoi a échoué (hors ligne ?). Réessaie plus tard.'); }
  $('bdiagsend').disabled = false; return ok;
}
