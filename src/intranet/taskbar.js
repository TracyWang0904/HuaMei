import { h } from '../ui/dom.js';
import { icon } from '../ui/icons.js';
import { t } from '../core/i18n.js';
import { on } from '../core/events.js';
import { nowParts } from '../core/clock.js';
import { gameMap } from '../core/data.js';
import { listWindows, focusWindow, bringToFront } from '../ui/window.js';
import { isUnlocked, accountName } from './terminal.js';

const pad = (n) => String(n).padStart(2, '0');

// 基地内网桌面最下面的任务栏：START（切换账号、存档、断开）、开着的窗口、当前账号、时钟
export function createTaskbar({ current, onConnect, onSave, onLeave }) {
  let menuOpen = false, floorOpen = null;
  const menu = h('div', { class: 'startmenu', hidden: true });
  const wins = h('div', { class: 'tb-wins' });
  const clock = h('span', { class: 'tray' });
  const who = h('span', { class: 'tray tb-who' });
  const refresh = () => { who.textContent = accountName(current()); };
  const tick = () => { const { hour, minute } = nowParts(); clock.textContent = `${pad(hour)}:${pad(minute)}`; };
  tick();
  const timer = setInterval(tick, 5000);

  const closeMenu = () => { menuOpen = false; floorOpen = null; menu.hidden = true; start.classList.remove('on'); };
  // START 菜单只做三件事：切换账号（按楼层展开）、存档/读取、断开连接
  const drawMenu = () => {
    menu.replaceChildren(
      h('div', { class: 'sm-banner' }, h('span', {}, t('start.banner'))),
      h('ul', { class: 'sm-list' },
        h('li', { class: 'sm-who' }, icon('computer', 32), h('span', {}, accountName(current()))),
        h('li', { class: 'sep' }),
        gameMap.floors.map((f) => {
          const open = floorOpen === f.id;
          const items = f.places.filter((p) => !p.hidden || isUnlocked(p.id));
          return h('li', { class: 'sm-floor' + (open ? ' on' : '') },
            h('button', { type: 'button', onclick: (e) => { e.stopPropagation(); floorOpen = open ? null : f.id; drawMenu(); } },
              icon('folder', 32), h('span', {}, f.name), h('i', { class: 'arr' }, '▸')),
            open ? h('ul', { class: 'sm-sub' }, items.map((p) => {
              const ok = isUnlocked(p.id);
              const here = p.id === current();
              return h('li', { class: here ? 'cur' : '' }, h('button', { type: 'button', disabled: !ok, onclick: () => { closeMenu(); if (!here) onConnect(p.id); } },
                icon(ok ? 'computer' : 'key', 20), h('span', {}, ok ? accountName(p.id) : t('portal.locked'))));
            })) : null);
        }),
        h('li', { class: 'sep' }),
        h('li', {}, h('button', { type: 'button', onclick: () => { closeMenu(); onSave(); } }, icon('documents', 32), h('span', {}, t('start.save')))),
        h('li', { class: 'sep' }),
        h('li', {}, h('button', { type: 'button', onclick: () => { closeMenu(); onLeave(); } }, icon('computer', 32), h('span', {}, t('start.leave'))))));
  };

  const start = h('button', { type: 'button', class: 'btn tb-start', onclick: (e) => {
    e.stopPropagation();
    menuOpen = !menuOpen; floorOpen = null;
    menu.hidden = !menuOpen; start.classList.toggle('on', menuOpen);
    if (menuOpen) drawMenu();
  } }, icon('flag', 20), h('b', {}, 'START'));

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

  const el = h('div', { class: 'itask' }, menu, start, wins, h('span', { class: 'sp' }), who, clock);
  const destroy = () => { clearInterval(timer); offWins(); document.removeEventListener('pointerdown', onDoc); el.remove(); };
  return { el, destroy, refresh };
}
