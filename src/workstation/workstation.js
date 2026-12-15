import { h, richText } from '../ui/dom.js';
import { appIcon } from '../ui/icons.js';
import { openModal } from '../ui/modal.js';
import { openWindow } from '../ui/window.js';
import { t } from '../core/i18n.js';
import * as S from '../core/state.js';
import { applyEffects, meets } from '../core/effects.js';
import { resolveApp } from '../core/data.js';
import { puzzlePanel } from '../puzzle/puzzle-panel.js';
import { markRead } from '../ui/doc-viewer.js';
import { logView } from '../ui/logbook.js';
import { imView } from '../ui/imview.js';

// BN内网工作站：应用直接摆在内网桌面上，每个应用开一个自己的窗口。
// 个人应用要先登录这台电脑（弹一个密码框），新闻、天气这类共用应用不用。
export const isLocked = (comp, app) => !!comp.login && !app.shared && !S.get().loggedIn.includes(comp.id);

export function openApp(comp, raw) {
  if (isLocked(comp, raw)) return openLogin(comp, () => openApp(comp, raw));
  const app = resolveApp(raw);
  openWindow({ id: `app-${comp.id}-${app.id}`, title: app.name, iconName: appIcon(app), className: 'appwin' + (app.style === 'terminal' ? ' termwin' : ''), width: app.width ?? 560, height: app.height ?? 380, body: appBody(app, comp) });
}

// 登录：钥匙图标 + 输入框
function openLogin(comp, then) {
  const m = openModal({ title: `${t('ws.title')} - ${comp.name}`, body: h('div', { class: 'wlogin' },
    comp.owner ? h('p', {}, t('ws.owner', { name: comp.owner })) : null,
    puzzlePanel(comp.login, { onSolved: () => { applyEffects([{ login: comp.id }]); setTimeout(() => { m.close(); then(); }, 500); } })) });
}

// 应用窗口。条目可以：
//   lock        带一道密码（日记分卷），解开前只显示密码框
//   appendIf    满足条件才追加的一行（比如带走了录音笔才出现的日志）
//   actions     条目下面的按钮（比如办公桌电子锁的“解锁”），点一次生效
function appBody(app, comp) {
  if (app.layout === 'log') return logView({ name: app.name, entries: app.entries ?? [], idPrefix: `${comp.id}/${app.id}` });
  if (app.layout === 'im') return imView({ name: app.name, entries: app.entries ?? [], idPrefix: `${comp.id}/${app.id}` });
  const entries = app.entries ?? [];
  const view = h('div', { class: 'entry' + (entries.some((e) => e.pages) ? ' paged' : '') });
  let current;

  const body = (e) => {
    const done = (id) => S.get().flags.includes(`act:${id}`);
    // 做过某个操作之后，条目内容换成操作完成后的文字
    let text = (e.actions ?? []).find((a) => done(a.id) && a.doneText)?.doneText ?? e.text;
    for (const extra of e.appendIf ?? []) if (meets(extra.when)) text += `\n${extra.text}`;
    const source = e.source ?? app.name;
    return [
      e.title ? h('h3', {}, e.title) : null,
      e.table ? tableView(e.table, source) : e.pages ? pagesView(e.pages, source) : richText(text, { source }),
      ...(e.actions ?? []).map((a) => {
        if (done(a.id)) return null;
        const btn = h('button', {
          type: 'button', class: 'btn',
          onclick: () => { applyEffects([...(a.effects ?? []), { flag: `act:${a.id}` }]); show(e, current); },
        }, a.label);
        return h('div', { class: 'btn-row' }, btn);
      }),
    ].filter(Boolean);
  };

  const show = (e, btn) => {
    current?.classList.remove('sel'); current = btn; btn?.classList.add('sel');
    if (e.lock && !S.get().solved.includes(e.lock.id)) {
      view.replaceChildren(h('h3', {}, e.title ?? ''), puzzlePanel(e.lock, { onSolved: () => setTimeout(() => show(e, current), 500) }));
      return;
    }
    markRead(`${comp.id}/${app.id}/${e.id}`);
    view.replaceChildren(...body(e));
  };
  const btns = entries.map((e) => h('button', { type: 'button', onclick: (ev) => show(e, ev.currentTarget) }, e.title ?? e.id));
  const list = entries.length > 1 ? h('div', { class: 'entry-list' }, btns) : null;
  if (entries[0]) show(entries[0], btns[0]);

  return h('div', { class: 'appwin-body' }, list, view);
}

// 表格式资料：第一列是名字，后面每调整一次多填一格，没有的格子留“—”
function tableView({ head, rows }, source) {
  return h('table', { class: 'dtable' },
    h('thead', {}, h('tr', {}, head.map((x) => h('th', {}, x)))),
    h('tbody', {}, rows.map((r) => h('tr', {}, head.map((_, i) => h('td', {}, r[i] ? richText(r[i], { source }) : '—'))))));
}

// 翻页式档案：第一页基本信息，后面是调动记录等
function pagesView(pages, source) {
  let i = 0;
  const page = h('div', { class: 'dp-page' });
  const prev = h('button', { type: 'button', class: 'btn', onclick: () => go(i - 1) }, `◀ ${t('log.older')}`);
  const next = h('button', { type: 'button', class: 'btn', onclick: () => go(i + 1) }, `${t('log.newer')} ▶`);
  const num = h('span', { class: 'dp-num' });
  const go = (n) => {
    if (n < 0 || n >= pages.length) return;
    i = n;
    page.replaceChildren(h('h4', {}, pages[i].label), richText(pages[i].text, { source }));
    num.textContent = `${i + 1} / ${pages.length}`;
    prev.disabled = i === 0; next.disabled = i === pages.length - 1;
  };
  go(0);
  return h('div', { class: 'dpages' }, page, h('div', { class: 'dp-bar' }, prev, num, next));
}
