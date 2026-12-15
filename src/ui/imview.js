import { h, richText } from './dom.js';
import { t } from '../core/i18n.js';
import { markRead } from './doc-viewer.js';

// 站内联络：版式和日志一样（左边联系人或群聊，点击切换），右边是气泡对话。
// 条目：{ id, title（群聊写成“名字（人数）”）, me（这台电脑的主人）, messages: [{ from, text, time? }] }，time 是这条之前的时间分隔
export function imView({ name, entries, idPrefix }) {
  let idx = 0;
  const addr = h('span', { class: 'exp-addr' });
  const view = h('div', { class: 'lg-main im-main' });
  const side = h('div', { class: 'lg-side' }, entries.map((e, i) => h('button', { type: 'button', onclick: () => go(i) }, e.title ?? e.id)));
  const go = (i) => {
    idx = i;
    const e = entries[i];
    [...side.children].forEach((b, j) => b.classList.toggle('sel', j === i));
    addr.textContent = `C:\\${name}\\${e.title ?? e.id}`;
    markRead(`${idPrefix}/${e.id}`);
    const group = new Set(e.messages.map((m) => m.from).filter((f) => f !== e.me)).size > 1;
    view.replaceChildren(h('div', { class: 'im-head' }, e.title ?? e.id),
      ...e.messages.flatMap((m) => {
        const mine = m.from === e.me;
        return [
          m.time ? h('div', { class: 'im-time' }, m.time) : null,
          h('div', { class: 'im-msg' + (mine ? ' me' : '') },
            group && !mine ? h('span', { class: 'im-from' }, m.from) : null,
            h('div', { class: 'im-bub' }, richText(m.text, { source: e.source ?? name }))),
        ].filter(Boolean);
      }));
    view.scrollTop = 0;
  };
  go(0);
  return h('div', { class: 'appwin-body logbook' },
    h('div', { class: 'exp-bar' }, addr),
    h('div', { class: 'lg-cols' }, side, view));
}
