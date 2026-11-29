import { h } from './dom.js';
import { t } from '../core/i18n.js';
import * as S from '../core/state.js';

// 开场内容提示：黑屏居中的红字，点击或按键确认后才进入
export function ensureContentAck(then) {
  if (S.get().contentAck) return then();
  const screen = h('div', { class: 'warnscreen', tabindex: '0' },
    h('p', { class: 'warn-text' }, t('warn.body')),
    h('p', { class: 'warn-tap' }, t('warn.tap')));
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    document.removeEventListener('keydown', onKey);
    S.update((s) => { s.contentAck = true; });
    screen.classList.add('out');                       // 文字渐隐
    setTimeout(() => {
      then();                                          // 桌面在黑屏下面先建好
      screen.classList.add('reveal');                  // 黑屏渐隐，桌面渐现
      setTimeout(() => screen.remove(), 1200);
    }, 900);
  };
  const onKey = (e) => { if (e.key === 'Enter' || e.key === ' ') go(); };
  screen.addEventListener('click', go);
  document.addEventListener('keydown', onKey);
  document.body.append(screen);
  screen.focus();
}
