// “现在”：用玩家电脑的真实时间（时:分），日期是 JT188.10.17 + 开局以来过了几个自然日。
// 资料里写死的“今天 20:36”“昨天 21:14”之类，都是按开局时刻 21:40 为基准写的；显示时换算成相对开局时刻的偏移，
// 再贴到玩家的真实时间上，保证和右上角的时钟对得上。
import { get } from './state.js';

const START_MIN = 21 * 60 + 40; // 剧本里记者打开电脑的时间
const DAY = 86400000;
const pad = (n) => String(n).padStart(2, '0');
const sod = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const sessionStart = Date.now(); // 这次打开页面的时刻：资料里写死的“今天 20:36”都以它为基准换算
const startDate = () => new Date(get().startedAt ?? Date.now());
// 某个时刻是开局后的第几个自然日（0 = 开局当天）
const dayIndex = (d) => Math.round((sod(d) - sod(startDate())) / DAY);

export function nowParts() {
  const d = new Date();
  return { month: 10, day: 17 + dayIndex(d), hour: d.getHours(), minute: d.getMinutes() };
}

export function nowString() {
  const { day, hour, minute } = nowParts();
  return `JT188.10.${pad(day)}  ${pad(hour)}:${pad(minute)}`;
}

// 距开局时刻 min 分钟的那个时刻，写成 “今天 / 昨天 HH:MM”（更早的写成 JT 日期）
function stamp(min, asJT) { return fmt(new Date(sessionStart + min * 60000), asJT); }
function fmt(d, asJT) {
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const back = Math.round((sod(new Date()) - sod(d)) / DAY); // 距离真实的今天几天
  if (!asJT && back === 0) return `今天 ${hm}`;
  if (!asJT && back === 1) return `昨天 ${hm}`;
  return `JT188.10.${pad(17 + dayIndex(d))} ${hm}`;
}

// 把资料里写死的时间换成对得上真实时钟的时间。认不出来的原样返回。
// 在开局时刻之后才会发生的时间：给了 clamp 就压到“开局 + clamp 分钟”，否则挪到前一天。
export function relText(s, { clamp } = {}) {
  const m = /^(今天|昨天|JT188\.10\.17) ?(\d\d):(\d\d)$/.exec(s ?? '');
  if (!m) return s;
  let off = +m[2] * 60 + +m[3] - START_MIN - (m[1] === '昨天' ? 1440 : 0);
  if (off > 0) off = clamp ?? off - 1440;
  return stamp(off, m[1].startsWith('JT'));
}

// 某个真实时间戳，写成 “今天 HH:MM”（事件发生时记下的时间用它）
export const stampMs = (ms) => fmt(new Date(ms), false);
