// Navigation entre les onglets.
import { ui } from './display.js';
import { $ } from './dom.js';
import { drawList, editSummary, renderList } from './editor.js';
import { renderHist } from './histview.js';
import { renderMedia } from './mediaview.js';
import { renderPlan } from './plan.js';

export const showView = v => {
  document.querySelectorAll('nav button').forEach(x => x.setAttribute('aria-current', x.dataset.v === v));
  for (const x of ['run', 'prog', 'media', 'hist', 'dev', 'reg']) $('v-' + x).hidden = x !== v;
  if (v === 'media') renderMedia();
  if (v === 'hist') renderHist();
  if (v === 'prog') { $('plistWrap').hidden = false; $('peditWrap').hidden = true; $('pgen').hidden = $('pgpx').hidden = true; renderPlan(); renderList(); }
  if (v === 'run') ui();
  scrollTo(0, 0);
};
export function bindNav() {
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => showView(b.dataset.v));
  const ro = new ResizeObserver(() => { ui(); if (!$('v-prog').hidden) $('peditWrap').hidden ? drawList() : editSummary(); });
  ro.observe(document.querySelector('main'));
}
