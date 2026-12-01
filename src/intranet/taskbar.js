import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { t } from '../core/i18n.js';
import { on } from '../core/events.js';
import { nowParts } from '../core/clock.js';
import { gameMap } from '../core/data.js';
import { listWindows, focusWindow, bringToFront } from '../ui/window.js';
import { isUnlocked } from './terminal.js';

const pad = (n) => String(n).padStart(2, '0');

// 基地内网桌面最下面的任务栏：START（楼层分类 → 终端）、快捷图标、开着的窗口、时钟
export function createTaskbar({ onConnect, onNotebook, onLeave }) {
  let menuOpen = false, floorOpen = null;
  const menu = h('div', { class: 'startmenu', hidden: true });
  const wins = h('div', { class: 'tb-wins' });
  const clock = h('span', { class: 'tray' });
  const tick = () => { const { hour, minute } = nowParts(); clock.textContent = `${pad(hour)}:${pad(minute)}`; };
  tick();
  const timer = setInterval(tick, 5000);

  const closeMenu = () => { menuOpen = false; floorOpen = null; menu.hidden = true; start.classList.remove('on'); };
  const drawMenu = () => {
    menu.replaceChildren(
      h('div', { class: 'sm-banner' }, h('span', {}, 'BN内网')),
      h('ul', { class: 'sm-list' },
        gameMap.floors.map((f) => {
          const open = floorOpen === f.id;
          const items = f.places.filter((p) => !p.hidden || isUnlocked(p.id));
          return h('li', { class: 'sm-floor' + (open ? ' on' : '') },
            h('button', { type: 'button', onclick: (e) => { e.stopPropagation(); floorOpen = open ? null : f.id; drawMenu(); } },
              icon('folder', 22), h('span', {}, f.name), h('i', { class: 'arr' }, '▸')),
            open ? h('ul', { class: 'sm-sub' }, items.map((p) => {
              const ok = isUnlocked(p.id);
              return h('li', {}, h('button', { type: 'button', disabled: !ok, onclick: () => { closeMenu(); onConnect(p.id); } },
                icon(ok ? 'computer' : 'key', 18), h('span', {}, ok ? p.name : t('portal.locked'))));
            })) : null);
        }),
        h('li', { class: 'sep' }),
        h('li', {}, h('button', { type: 'button', onclick: () => { closeMenu(); onNotebook(); } }, icon('book', 22), h('span', {}, t('shell.intranet.nb')))),
        h('li', {}, h('button', { type: 'button', onclick: () => { closeMenu(); onLeave(); } }, icon('computer', 22), h('span', {}, t('shell.intranet.leave'))))));
  };

  const start = h('button', { type: 'button', class: 'btn tb-start', onclick: (e) => {
    e.stopPropagation();
    menuOpen = !menuOpen; floorOpen = null;
    menu.hidden = !menuOpen; start.classList.toggle('on', menuOpen);
    if (menuOpen) drawMenu();
  } }, icon('flag', 18), h('b', {}, 'START'));

  const quick = h('div', { class: 'tb-quick' },
    h('button', { type: 'button', title: t('shell.intranet.nb'), onclick: onNotebook }, icon('book', 20)));

  const drawWins = () => {
    wins.replaceChildren(...listWindows().map((w) => {
      const hidden = w.el.classList.contains('minimized');
      const top = !hidden && w.el.style.zIndex && Number(w.el.style.zIndex) === Math.max(...listWindows().map((x) => Number(x.el.style.zIndex) || 0));
      return h('button', { type: 'button', class: 'btn tb-win' + (top ? ' on' : ''), onclick: () => {
        if (top) { w.el.classList.add('minimized'); drawWins(); } else focusWindow(w);
      } }, icon(w.iconName ?? 'doc', 16), h('span', {}, w.title));
    }));
  };
  const offWins = on('windows', drawWins);
  const onDoc = (e) => { if (menuOpen && !menu.contains(e.target) && !start.contains(e.target)) closeMenu(); };
  document.addEventListener('pointerdown', onDoc);
  document.addEventListener('pointerup', () => setTimeout(drawWins, 0));

  const el = h('div', { class: 'itask' }, menu, start, quick, wins, h('span', { class: 'sp' }), clock);
  const destroy = () => { clearInterval(timer); offWins(); document.removeEventListener('pointerdown', onDoc); el.remove(); };
  return { el, destroy };
}
