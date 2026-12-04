import { h } from '../ui/dom.js';
import { openModal } from '../ui/modal.js';
import { t } from '../core/i18n.js';
import { on } from '../core/events.js';
import * as S from '../core/state.js';
import { notebookIntro } from '../core/data.js';
import { openWindow } from '../ui/window.js';

// 笔记本只显示：序章手写页、收录的词（按出处分页）、凭证。不写解释和推测。
// 版式和内网的日志一样：左边一栏是页（第一页、各个出处、凭证），右边是那一页的内容，顶上箭头翻页。
export function openNotebook() {
  const addr = h('span', { class: 'exp-addr' });
  const back = h('button', { type: 'button', class: 'exp-nav', 'aria-label': t('log.prev'), onclick: () => go(idx - 1) }, '←');
  const fwd = h('button', { type: 'button', class: 'exp-nav', 'aria-label': t('log.next'), onclick: () => go(idx + 1) }, '→');
  const side = h('div', { class: 'lg-side' });
  const view = h('div', { class: 'lg-main' });
  const body = h('div', { class: 'nb logbook' }, h('div', { class: 'exp-bar' }, back, fwd, addr), h('div', { class: 'lg-cols' }, side, view));
  const empty = () => h('p', { class: 'empty' }, t('notebook.empty'));
  const list = (xs) => (xs.length ? h('ul', {}, xs.map((x) => h('li', {}, x))) : empty());

  let idx = 0, current = 'intro', pages = [];
  const buildPages = () => {
    const s = S.get();
    const bySource = new Map();
    for (const [w, srcs] of Object.entries(s.notebook)) {
      if (!bySource.has(srcs[0])) bySource.set(srcs[0], []);
      bySource.get(srcs[0]).push(w);
    }
    return [
      { key: 'intro', label: t('notebook.first'), content: () => [h('h3', {}, notebookIntro.title), h('p', { class: 'paper' }, notebookIntro.text)] },
      ...[...bySource].map(([src, words]) => ({ key: `src:${src}`, label: src, content: () => [h('h3', {}, src), list(words)] })),
      { key: 'items', label: t('notebook.items'), content: () => [h('h3', {}, t('notebook.items')), list(s.items.map((i) => i.name))] },
    ];
  };
  const go = (i) => {
    if (i < 0 || i >= pages.length) return;
    idx = i; current = pages[i].key;
    [...side.children].forEach((b, j) => b.classList.toggle('sel', j === i));
    side.children[i].scrollIntoView?.({ block: 'nearest' });
    back.disabled = i === 0; fwd.disabled = i === pages.length - 1;
    addr.textContent = `${t('notebook.title')}\\${pages[i].label}`;
    view.replaceChildren(...pages[i].content());
  };
  // 开着笔记本时又收录了词：重排左边栏，停在原来那一页
  const render = () => {
    pages = buildPages();
    side.replaceChildren(...pages.map((p, i) => h('button', { type: 'button', onclick: () => go(i) }, p.label)));
    go(Math.max(0, pages.findIndex((p) => p.key === current)));
  };
  render();
  const off = on('state', render);
  // 记者的电脑上是“备忘录”（macOS 窗口）；进了内网，笔记本仍是千禧年风格的小窗口
  if (document.body.classList.contains('in-intranet')) openModal({ title: t('notebook.title'), body, className: 'notebook' + (document.querySelector('.intranet.login') ? ' terminal' : ''), onClose: off });
  else openWindow({ id: 'notebook', title: t('shell.app.notebook'), body, kind: 'flat', className: 'notewin', width: 600, onClose: off });
}
