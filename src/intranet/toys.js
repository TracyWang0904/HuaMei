import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { t } from '../core/i18n.js';
import { nowString } from '../core/clock.js';
import { openModal, openMsgBox } from '../ui/modal.js';
import { openWindow } from '../ui/window.js';
import { openDoc } from '../ui/doc-viewer.js';

// 桌面上的“日常”应用：和剧情无关，只是让玩家觉得真的在操作一台旧电脑。
// 里面用到的窗口：错误提示、确认、进度条、文件下载、播放器、资源管理器。文字都在语言包里。

export const errorBox = (text, title = t('err.title')) => openMsgBox({ title, text, kind: 'error' });

// 是 / 否 确认框
export function confirmBox({ title, text, kind = 'warning', onYes }) {
  const m = openModal({ title, className: 'msgbox', body: [
    h('div', { class: 'msg-row' }, icon(kind, 32), h('p', {}, text)),
    h('div', { class: 'btn-row center' },
      h('button', { type: 'button', class: 'btn default', onclick: () => { m.close(); onYes?.(); } }, t('yes')),
      h('button', { type: 'button', class: 'btn', onclick: () => m.close() }, t('no'))),
  ] });
  return m;
}

// 进度条（蓝色小方块一格一格走），走完调用 onDone；取消则不调用
export function progressBox({ title, text, ms = 2400, onDone }) {
  const fill = h('div', { class: 'pfill' });
  let m, timer;
  const stop = () => { clearInterval(timer); m.close(); };
  m = openModal({ title, className: 'msgbox progress', closable: false, body: [
    h('div', { class: 'msg-row' }, h('p', {}, text)),
    h('div', { class: 'pbar' }, fill),
    h('div', { class: 'btn-row center' }, h('button', { type: 'button', class: 'btn', onclick: stop }, t('progress.cancel'))),
  ] });
  let v = 0;
  const step = 100 / (ms / 120);
  timer = setInterval(() => {
    v = Math.min(100, v + step * (0.4 + Math.random() * 1.2));
    fill.style.width = `${v}%`;
    if (v >= 100) { stop(); onDone?.(); }
  }, 120);
  return m;
}

// 一个只有图标的资源管理器窗口（我的电脑、我的文档）
function explorer({ id, title, addr, items, iconName = 'folder-open' }) {
  const grid = h('div', { class: 'exp-grid' }, items.map((it) => h('button', { type: 'button', class: 'exp-file', onclick: it.run },
    icon(it.icon, 44), h('span', {}, it.label))));
  return openWindow({ id, title, iconName, width: 480, body: h('div', { class: 'term-page' },
    h('div', { class: 'exp-bar' }, h('span', { class: 'exp-nav' }, '←'), h('span', { class: 'exp-nav dis' }, '→'), h('span', { class: 'exp-addr' }, addr), h('span', { class: 'exp-nav' }, '≡')),
    grid, h('div', { class: 'exp-status' }, t('shell.exp.count', { n: items.length }))) });
}

// 先走进度条再报错：网上邻居、浏览器、拨号网络
const searchThenFail = (title, progress, fail) => () => progressBox({ title, text: t(progress), onDone: () => errorBox(t(fail), t('err.title')) });

function openMyComputer(openShare) {
  explorer({ id: 'toy-mypc', title: t('mypc.title'), addr: t('mypc.title'), iconName: 'computer', items: [
    { icon: 'documents', label: t('mypc.a'), run: () => errorBox(t('err.floppy')) },
    { icon: 'computer', label: t('mypc.c'), run: () => errorBox(t('err.disk')) },
    { icon: 'folder-open', label: t('mypc.d'), run: openShare },
    { icon: 'cd', label: t('mypc.e'), run: () => errorBox(t('err.cd')) },
  ] });
}

function openMyDocs() {
  const doc = (k) => () => openDoc({ title: t(`docs.${k}`), text: t(`docs.${k}.text`) }, `toy-${k}`);
  explorer({ id: 'toy-docs', title: t('docs.title'), addr: `C:\\${t('docs.title')}\\`, items: [
    { icon: 'file-text', label: t('docs.f1'), run: doc('f1') },
    { icon: 'file-text', label: t('docs.f2'), run: doc('f2') },
    { icon: 'setup', label: t('docs.f3'), run: () => progressBox({ title: t('download.title'), text: t('download.text', { name: t('docs.f3') }), ms: 3200, onDone: () => errorBox(t('download.fail')) }) },
    { icon: 'mypics', label: t('docs.f4'), run: () => explorer({ id: 'toy-pics', title: t('docs.f4'), addr: `C:\\${t('docs.title')}\\${t('docs.f4')}\\`, items: [] }) },
  ] });
}

function openBin() {
  confirmBox({ title: t('bin.confirm.title'), text: t('bin.confirm'), onYes: () => progressBox({
    title: t('bin.progress.title'), text: t('bin.progress'), ms: 2000,
    // 失败时叠出一串报错窗口，每个错开一点
    onDone: () => { for (let i = 0; i < 3; i++) setTimeout(() => { const m = errorBox(t('bin.fail')); const w = m.el.querySelector('.modal-win'); w.style.transform = `translate(${(i - 1) * 26}px, ${(i - 1) * 26}px)`; }, i * 220); },
  }) });
}

function openFilm() {
  const status = h('span', {}, t('film.status'));
  openWindow({ id: 'toy-film', title: t('film.title'), iconName: 'film', width: 420, body: h('div', { class: 'player' },
    h('div', { class: 'screen' }),
    h('div', { class: 'pctl' },
      h('button', { type: 'button', class: 'btn', onclick: () => errorBox(t('film.fail')) }, '▶ ' + t('film.play')),
      h('i', { class: 'seek' }, h('b', {})), status)) });
}

function openClock() {
  const face = h('p', { class: 'bigclock' });
  const tick = () => { face.textContent = nowString(); };
  tick();
  const timer = setInterval(tick, 1000);
  openWindow({ id: 'toy-clock', title: t('clock.title'), iconName: 'calendar', width: 300, onClose: () => clearInterval(timer),
    body: h('div', { class: 'clockwin' }, icon('calendar', 48), face) });
}

function openSetup() {
  confirmBox({ title: t('setup.title'), text: t('setup.confirm'), kind: 'info', onYes: () => progressBox({
    title: t('setup.title'), text: t('setup.progress'), ms: 3000,
    onDone: () => { const m = openModal({ title: t('setup.title'), className: 'msgbox', body: [
      h('div', { class: 'msg-row' }, icon('setup', 32), h('p', {}, t('setup.done'))),
      h('div', { class: 'btn-row center' }, h('button', { type: 'button', class: 'btn default', onclick: () => m.close() }, t('common.ok')),
        h('button', { type: 'button', class: 'btn', onclick: () => { m.close(); errorBox(t('setup.fail')); } }, t('setup.uninstall'))),
    ] }); },
  }) });
}

// 桌面图标：按从上到下、从左到右的顺序排
export function deskItems({ openNotebook, openShare }) {
  return [
    { id: 'notebook', icon: 'notes', run: openNotebook },
    { id: 'mypc', icon: 'computer', run: () => openMyComputer(openShare) },
    { id: 'docs', icon: 'documents', run: openMyDocs },
    { id: 'net', icon: 'network', run: searchThenFail(t('net.title'), 'net.searching', 'net.fail') },
    { id: 'bin', icon: 'trash', run: openBin },
    { id: 'web', icon: 'globe', run: searchThenFail(t('web.title'), 'web.progress', 'web.fail') },
    { id: 'dial', icon: 'phone', run: searchThenFail(t('dial.title'), 'dial.progress', 'dial.fail') },
    { id: 'cd', icon: 'cd', run: () => errorBox(t('cd.fail')) },
    { id: 'film', icon: 'film', run: openFilm },
    { id: 'clock', icon: 'calendar', run: openClock },
    { id: 'setup', icon: 'setup', run: openSetup },
    { id: 'find', icon: 'find', run: searchThenFail(t('find.title'), 'find.progress', 'find.fail') },
    { id: 'help', icon: 'book2', run: () => errorBox(t('help.fail'), t('help.title')) },
  ];
}
