import { h } from '../ui/dom.js';
import { openModal } from '../ui/modal.js';
import { openWindow } from '../ui/window.js';
import { t } from '../core/i18n.js';
import * as S from '../core/state.js';
import { on } from '../core/events.js';
import { nowString } from '../core/clock.js';
import { places, shell, gameMap } from '../core/data.js';
import { deskItems, confirmBox } from '../intranet/toys.js';
import { openSavePanel } from '../ui/save-panel.js';
import { puzzlePanel } from '../puzzle/puzzle-panel.js';
import { terminalBody } from '../intranet/terminal.js';
import { createTaskbar } from '../intranet/taskbar.js';
import { icon } from '../ui/icons.js';
import { openNotebook } from '../notebook/notebook-ui.js';

// 在浏览器里输入内网链接后，整块屏幕换成 BN内网：先是黑底绿字的接入页，登录后是千禧年桌面 + 门户。
// 记者的桌面、浏览器、聊天都被盖住；底部只留“笔记本”和“断开连接”。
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
  document.querySelectorAll('.xwin, .modal-overlay').forEach((el) => el.remove());
  document.body.classList.remove('in-intranet');
}

let task = null;
function render() {
  if (!layer) return;
  layer.className = 'intranet ' + (loggedIn() ? 'desk' : 'login');
  if (!loggedIn()) {
    const bar = h('div', { class: 'ibar' }, h('button', { type: 'button', class: 'btn', onclick: openNotebook }, t('shell.intranet.nb')), h('span', { class: 'sp' }), h('button', { type: 'button', class: 'btn', onclick: leaveIntranet }, t('shell.intranet.leave')));
    layer.replaceChildren(loginPage(), bar);
    return;
  }
  layer.replaceChildren(h('div', { class: 'idesk' }, deskItems({ openNotebook, openShare }).map((it) =>
    h('button', { type: 'button', class: 'dicon2', onclick: (e) => { selectIcon(e.currentTarget); it.run(); } },
      h('span', { class: 'di-ico' }, icon(it.icon, 48)), h('span', { class: 'di-name' }, t(`idesk.${it.id}`))))));
  if (!task) { task = createTaskbar({ onConnect: connect, onSave: () => openSavePanel(() => location.reload(), 'win98'), onLeave: askLeave }); document.body.append(task.el); }
}

const selectIcon = (el) => { document.querySelectorAll('.dicon2.sel').forEach((x) => x.classList.remove('sel')); el.classList.add('sel'); };
const askLeave = () => confirmBox({ title: t('leave.title'), text: t('leave.text'), onYes: leaveIntranet });
// 我的电脑里的“BN共享盘”：打开最近连接的终端，没连过就打开第一个可进的
let lastPlace = null;
const openShare = () => connect(lastPlace ?? gameMap.floors.flatMap((f) => f.places).find((p) => p.initial).id);

function loginPage() {
  return h('div', { class: 'ilogin' },
    h('p', { class: 'ititle' }, t('shell.intranet.title')),
    puzzlePanel(shell.intranet.login, { terminal: true, onSolved: () => setTimeout(() => fadeSwitch(render), 500) }));
}

// 接入终端：弹一个小窗口“正在接入……”，然后切到该终端
export function connect(placeId) {
  if (!layer?.isConnected) { enterIntranet(); return setTimeout(() => connect(placeId), 1800); }
  const name = places[placeId].name;
  const m = openModal({ title: t('shell.portal.title'), className: 'msgbox', closable: false,
    body: h('div', { class: 'msg-row' }, h('p', {}, t('shell.connecting', { name }))) });
  setTimeout(() => { m.close(); openTerminal(placeId); }, 700);
}

export function openTerminal(placeId) {
  lastPlace = placeId;
  openWindow({ id: `term-${placeId}`, title: t('shell.term.title', { name: places[placeId].name }), iconName: 'folder-open', body: terminalBody(placeId), width: 560 });
}
