import { h, richText } from './dom.js';
import { openWindow } from './window.js';
import { t } from '../core/i18n.js';
import * as S from '../core/state.js';
import { applyEffects } from '../core/effects.js';

export function markRead(id) {
  if (!S.get().readDocs.includes(id)) S.update((s) => s.readDocs.push(id));
}

// 资料：记事本窗口（可以同时开好几份）。mirror=true 的是镜像字，需要点“翻转”才读得清
export function openDoc(doc, readId) {
  markRead(readId);
  if (doc.onOpen) applyEffects(doc.onOpen);
  const text = richText(doc.text, { source: doc.source ?? doc.title });
  const paper = h('div', { class: 'paper' + (doc.mirror ? ' mirror' : '') }, text);
  const menu = h('div', { class: 'np-menu' }, ...['file', 'edit', 'search', 'help'].map((k) => h('span', {}, t(`doc.menu.${k}`))),
    doc.mirror ? h('button', { type: 'button', class: 'np-flip', onclick: () => paper.classList.toggle('mirror') }, t('doc.flip')) : null);
  openWindow({ id: `doc-${readId}`, title: doc.title, iconName: 'file-text', className: 'notes', width: 520, height: 340, body: h('div', { class: 'np' }, menu, paper) });
}
