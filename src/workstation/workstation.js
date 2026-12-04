import { h, richText } from '../ui/dom.js';
import { icon, appIcon } from '../ui/icons.js';
import { openWindow } from '../ui/window.js';
import { t } from '../core/i18n.js';
import * as S from '../core/state.js';
import { applyEffects, meets } from '../core/effects.js';
import { computers, resolveApp } from '../core/data.js';
import { puzzlePanel } from '../puzzle/puzzle-panel.js';
import { openNotebook } from '../notebook/notebook-ui.js';
import { markRead } from '../ui/doc-viewer.js';

// BN内网工作站：双击电脑图标后弹出一个窗口。先是登录对话框（有锁屏壁纸说明），登录后变成应用图标窗口；
// 每个应用再各开一个自己的窗口，和内网桌面的任务栏统一，不再有嵌套的桌面。
export function openWorkstation(computerId) {
  const comp = computers[computerId];
  const needLogin = () => comp.login && !S.get().loggedIn.includes(comp.id);
  const body = h('div', { class: 'wsw' });
  const w = openWindow({ id: `ws-${computerId}`, title: `${t('ws.title')} - ${comp.name}`, iconName: 'computer', className: 'wswin', width: 560, body });

  function render() { body.replaceChildren(needLogin() ? loginView() : appsView()); }

  // 登录：素材里“Welcome”对话框的样子，钥匙图标 + 输入框。锁屏壁纸（原来摆在桌上的相框、明信片）的说明文字放在上面。
  function loginView() {
    const wall = comp.lockscreen
      ? h('div', { class: 'lockwall' }, comp.lockscreen.title ? h('h3', {}, comp.lockscreen.title) : null, richText(comp.lockscreen.text, { source: comp.lockscreen.source }))
      : null;
    return h('div', { class: 'wlogin' }, wall,
      h('div', { class: 'wl-row' }, h('div', { class: 'wl-main' },
        comp.owner ? h('p', {}, t('ws.owner', { name: comp.owner })) : null,
        puzzlePanel(comp.login, { onSolved: () => { applyEffects([{ login: comp.id }]); setTimeout(render, 500); } }))));
  }

  function appsView() {
    const apps = comp.apps.map(resolveApp);
    const open = (app) => {
      if (app.special === 'notebook') return openNotebook();
      openWindow({ id: `app-${comp.id}-${app.id}`, title: app.name, iconName: appIcon(app), className: 'appwin' + (app.style === 'terminal' ? ' termwin' : ''), width: app.width ?? 560, height: app.height ?? 380, body: appBody(app, comp) });
    };
    return h('div', { class: 'term-page' },
      h('div', { class: 'exp-bar' }, h('span', { class: 'exp-nav' }, '←'), h('span', { class: 'exp-nav dis' }, '→'),
        h('span', { class: 'exp-addr' }, `\\\\BN\\${comp.name}\\`), h('span', { class: 'exp-nav' }, '≡')),
      h('div', { class: 'exp-grid' }, apps.map((a) => h('button', { type: 'button', class: 'exp-file', onclick: () => open(a) }, icon(appIcon(a), 44), h('span', {}, a.name)))),
      h('div', { class: 'exp-status' }, t('shell.exp.count', { n: apps.length })));
  }

  render();
  return w;
}

// 应用窗口。条目可以：
//   lock        带一道密码（日记分卷），解开前只显示密码框
//   appendIf    满足条件才追加的一行（比如带走了录音笔才出现的日志）
//   actions     条目下面的按钮（比如办公桌电子锁的“解锁”），点一次生效
function appBody(app, comp) {
  if (app.layout === 'log') return logBody(app, comp);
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

// 日志式应用：左边一栏按日期排（最新在上），右边是那天的内容，顶上的左右箭头往前、往后翻
function logBody(app, comp) {
  const entries = app.entries ?? [];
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
    addr.textContent = `C:\\${app.name}\\${e.date ?? e.id}`;
    markRead(`${comp.id}/${app.id}/${e.id}`);
    let text = e.text;
    for (const extra of e.appendIf ?? []) if (meets(extra.when)) text += `\n${extra.text}`;
    view.replaceChildren(e.title ? h('h3', {}, e.title) : null, richText(text, { source: e.source ?? app.name }));
    view.scrollTop = 0;
  };
  go(0);
  return h('div', { class: 'appwin-body logbook' },
    h('div', { class: 'exp-bar' }, back, fwd, addr),
    h('div', { class: 'lg-cols' }, side, view));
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
