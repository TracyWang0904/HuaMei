// 笔记本数据：记下收录的词和点过它的出处，外加道具
import * as S from './state.js';

export const hasWord = (w) => w in S.get().notebook;

// 同一个词只算一次；换一处再点，只补记出处（合并短句要用）
export function collectWord(word, source) {
  if (S.get().notebook[word]?.includes(source)) return;
  S.update((s) => { (s.notebook[word] ??= []).push(source); });
}

// 把收录的词整理成短句。一组里的规则从上往下匹配，已经被前面短句用掉的词不再重复出现。
export function noteLines(groups, notebook) {
  const lines = [];
  for (const rules of groups) {
    const used = new Set();
    for (const r of rules) {
      if (r.words.some((w) => used.has(w) || !(w in notebook))) continue;
      if (r.from && !r.words.every((w) => notebook[w].includes(r.from))) continue;
      if (r.sources && !r.sources.every((src) => r.words.some((w) => notebook[w].includes(src)))) continue;
      r.words.forEach((w) => used.add(w));
      lines.push(r.text);
    }
  }
  return lines;
}
