import { h } from '../ui/dom.js';
import { openModal } from '../ui/modal.js';
import { openWindow, listWindows } from '../ui/window.js';
import { t } from '../core/i18n.js';
import * as S from '../core/state.js';
import { on } from '../core/events.js';
import { nowString } from '../core/clock.js';
import { places, shell, gameMap, resolveApp } from '../core/data.js';
import { deskItems, confirmBox } from '../intranet/toys.js';
import { openSavePanel } from '../ui/save-panel.js';
import { puzzlePanel } from '../puzzle/puzzle-panel.js';
import { terminalBody, isUnlocked, accountName, computersOf, sharedFiles, signature, activate, isDone, fileName, fileIconName } from '../intranet/terminal.js';
import { openApp, isLocked } from '../workstation/workstation.js';
import { createTaskbar } from '../intranet/taskbar.js';
import { icon, appIcon } from '../ui/icons.js';
import { openNotebook } from '../notebook/notebook-ui.js';

// 在浏览器里输入内网链接后，整块屏幕换成 BN内网：先是黑底绿字的接入页，登录后是千禧年桌面 + 门户。
// 记者的桌面、浏览器、聊天都被盖住。内网桌面就是当前账号的电脑，在 START 里切换账号。
let layer = null;
const loggedIn = () => S.get().solved.includes(shell.intranet.login.id);

// 换屏：先渐隐成黑屏，换完内容再渐现
function fadeSwitch(change) {
  const veil = h('div', { class: 'ifade' });
  document.body.append(veil);
  setTimeout(() => {
    change();
    veil.classList.add('out');
    setTimeout(() => veil.remove(), 900);
  }, 700);
}

export function enterIntranet() {
  if (layer?.isConnected) return;
  fadeSwitch(() => {
    document.body.classList.add('in-intranet');
    layer = h('div', { class: 'intranet' });
    document.body.append(layer);
    render();
  });
}

export function leaveIntranet() { fadeSwitch(closeIntranet); }
function closeIntranet() {
  layer?.remove(); layer = null;
  task?.destroy(); task = null;
  offState?.(); offState = null;
  document.querySelectorAll('.xwin, .modal-overlay').forEach((el) => el.remove());
  document.body.classList.remove('in-intranet');
}

let task = null, offState = null, sig = '';
function render() {
  if (!layer) return;
  layer.className = 'intranet ' + (loggedIn() ? 'desk' : 'login');
  if (!loggedIn()) {
    const bar = h('div', { class: 'ibar' }, h('button', { type: 'button', class: 'btn', onclick: openNotebook }, t('shell.intranet.nb')), h('span', { class: 'sp' }), h('button', { type: 'button', class: 'btn', onclick: leaveIntranet }, t('shell.intranet.leave')));
    layer.replaceChildren(loginPage(), bar);
    return;
  }
  const place = places[currentPlace()];
  sig = deskSignature(place);
  layer.replaceChildren(h('div', { class: 'idesk' }, desktopItems(place).map((it) =>
    h('button', { type: 'button', class: 'dicon2' + (it.done ? ' done' : ''), onclick: (e) => { selectIcon(e.currentTarget); it.run(); } },
      h('span', { class: 'di-ico' }, icon(it.icon, 48), it.locked ? h('span', { class: 'di-lock' }, icon('key', 20)) : null),
      h('span', { class: 'di-name' }, it.name)))));
  if (!task) {
    task = createTaskbar({ current: currentPlace, onConnect: connect, onSave: () => openSavePanel(() => location.reload(), 'win98'), onLeave: askLeave });
    document.body.append(task.el);
  }
  task.refresh();
  // 解开谜题、登录、拿到凭证后桌面内容会变
  offState ??= on('state', () => { if (loggedIn() && sig !== deskSignature(places[currentPlace()])) render(); });
}

const currentPlace = () => {
  const id = S.get().currentPlace;
  return id && isUnlocked(id) ? id : gameMap.floors.flatMap((f) => f.places).find((p) => p.initial).id;
};
const deskSignature = (place) => JSON.stringify([place.id, signature(place), S.get().loggedIn]);

// 当前账号桌面：固定摆设 → 站内联络、今日日程、值班日志、站内信（账号有才显示）→ 其他应用 → 共享文件
const SLOTS = ['im', 'tasks', 'schedule', 'dutylog', 'mail'];
function desktopItems(place) {
  const apps = computersOf(place).flatMap((comp) => comp.apps.map((raw) => ({ comp, raw, app: resolveApp(raw) })));
  const toItem = ({ comp, raw, app }) => ({ name: app.name, icon: appIcon(app), locked: isLocked(comp, raw), run: () => openApp(comp, raw) });
  const system = deskItems({ openNotebook, openShare }).map((it) => {
    const own = it.id === 'bin' && apps.find((a) => a.app.id === 'recycle');
    return own ? { ...toItem(own), name: t('idesk.bin'), icon: it.icon } : { ...it, name: t(`idesk.${it.id}`) };
  });
  const slots = SLOTS.flatMap((id) => apps.filter((a) => a.app.id === id));
  const others = apps.filter((a) => !SLOTS.includes(a.app.id) && a.app.id !== 'recycle' && !a.app.special);
  const files = sharedFiles(place).map((hs) => ({ name: fileName(hs), icon: fileIconName(hs), done: isDone(hs), run: () => activate(place, hs, render) }));
  return [...system, ...slots.map(toItem), ...others.map(toItem), ...files];
}

const selectIcon = (el) => { document.querySelectorAll('.dicon2.sel').forEach((x) => x.classList.remove('sel')); el.classList.add('sel'); };
const askLeave = () => confirmBox({ title: t('leave.title'), text: t('leave.text'), onYes: leaveIntranet });
// 我的电脑里的“BN共享盘”：当前账号的共享文件
const openShare = () => {
  const id = currentPlace();
  openWindow({ id: `term-${id}`, title: t('shell.term.title', { name: places[id].name }), iconName: 'folder-open', body: terminalBody(id), width: 560 });
};

function loginPage() {
  return h('div', { class: 'ilogin' },
    h('p', { class: 'ititle' }, t('shell.intranet.title')),
    puzzlePanel(shell.intranet.login, { terminal: true, onSolved: () => setTimeout(() => fadeSwitch(render), 500) }));
}

// 切换账号：弹一个小窗口“正在接入……”，关掉开着的窗口，桌面换成那台终端的内容
export function connect(placeId) {
  if (!layer?.isConnected) { enterIntranet(); return setTimeout(() => connect(placeId), 1800); }
  const name = places[placeId].name;
  const m = openModal({ title: t('shell.portal.title'), className: 'msgbox', closable: false,
    body: h('div', { class: 'msg-row' }, h('p', {}, t('shell.connecting', { name }))) });
  setTimeout(() => {
    m.close();
    listWindows().forEach((w) => w.close());
    S.update((s) => { s.currentPlace = placeId; });
    render();
  }, 700);
}
