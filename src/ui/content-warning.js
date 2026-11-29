import { h } from './dom.js';
import { t } from '../core/i18n.js';
import * as S from '../core/state.js';

// 开场内容提示：黑屏居中的红字，点击或按键确认后才进入
export function ensureContentAck(then) {
  if (S.get().contentAck) return then();
  const screen = h('div', { class: 'warnscreen', tabindex: '0' },
    h('p', { class: 'warn-text' }, t('warn.body')),
    h('p', { class: 'warn-tap' }, t('warn.tap')));
  const go = () => {
    document.removeEventListener('keydown', onKey);
    screen.remove();
    S.update((s) => { s.contentAck = true; });
    then();
  };
  const onKey = (e) => { if (e.key === 'Enter' || e.key === ' ') go(); };
  screen.addEventListener('click', go);
  document.addEventListener('keydown', onKey);
  document.body.append(screen);
  screen.focus();
}
