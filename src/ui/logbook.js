import { h, richText } from './dom.js';
import { t } from '../core/i18n.js';
import { meets } from '../core/effects.js';
import { markRead } from './doc-viewer.js';

// 日志版式：左边一栏按日期排（最新在上），右边是那天的内容，顶上的左右箭头往前、往后翻。工作站的日志应用和共享盘的日志文件都用它
export function logView({ name, entries, idPrefix }) {
  let idx = 0;
  const addr = h('span', { class: 'exp-addr' });
  const back = h('button', { type: 'button', class: 'exp-nav', 'aria-label': t('log.older'), onclick: () => go(idx + 1) }, '←');
  const fwd = h('button', { type: 'button', class: 'exp-nav', 'aria-label': t('log.newer'), onclick: () => go(idx - 1) }, '→');
  const view = h('div', { class: 'lg-main entry' });
  const side = h('div', { class: 'lg-side' }, entries.map((e, i) => h('button', { type: 'button', onclick: () => go(i) }, e.date ?? e.title ?? e.id)));
  const go = (i) => {
    if (i < 0 || i >= entries.length) return;
    idx = i;
    const e = entries[i];
    [...side.children].forEach((b, j) => b.classList.toggle('sel', j === i));
    side.children[i].scrollIntoView?.({ block: 'nearest' });
    back.disabled = i >= entries.length - 1; fwd.disabled = i <= 0;
    addr.textContent = `C:\\${name}\\${e.date ?? e.id}`;
    markRead(`${idPrefix}/${e.id}`);
    let text = e.text;
    for (const extra of e.appendIf ?? []) if (meets(extra.when)) text += `\n${extra.text}`;
    view.replaceChildren(e.title ? h('h3', {}, e.title) : null, richText(text, { source: e.source ?? name }));
    view.scrollTop = 0;
  };
  go(0);
  return h('div', { class: 'appwin-body logbook' },
    h('div', { class: 'exp-bar' }, back, fwd, addr),
    h('div', { class: 'lg-cols' }, side, view));
}
