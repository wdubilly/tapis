// Boîte de dialogue de confirmation. Sans bouton d'annulation si cancel est vide.
import { $ } from './dom.js';
import { t } from './i18n.js';

export const ask = (txt, ok = 'OK', cancel = t('Annuler')) => new Promise(res => {
  $('dlgt').textContent = txt; $('dlgok').textContent = ok; $('dlgno').textContent = cancel || ''; $('dlgno').hidden = !cancel;
  const d = $('dlg'); d.showModal();
  $('dlgok').onclick = () => { d.close(); res(true); }; $('dlgno').onclick = () => { d.close(); res(false); };
});
