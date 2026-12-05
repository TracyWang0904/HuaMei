// 数据校验：JSON 能解析、[[词]] 标记配对、数据里不出现明文答案字段
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('../data', import.meta.url).pathname;
let errors = 0;
const fail = (f, m) => { errors++; console.error(`✗ ${relative(root, f)}：${m}`); };

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.json')) check(p);
  }
}

function check(file) {
  let data;
  const raw = readFileSync(file, 'utf8');
  try { data = JSON.parse(raw); } catch (e) { return fail(file, `JSON 解析失败：${e.message}`); }
  (function visit(v, path) {
    if (typeof v === 'string') {
      const open = (v.match(/\[\[/g) || []).length, close = (v.match(/\]\]/g) || []).length;
      if (open !== close) fail(file, `${path} 的 [[ ]] 不配对`);
    } else if (Array.isArray(v)) v.forEach((x, i) => visit(x, `${path}[${i}]`));
    else if (v && typeof v === 'object') {
      for (const [k, x] of Object.entries(v)) {
        if (k === 'answer') fail(file, `${path}.answer 不允许存明文答案，请用 answerHash`);
        visit(x, `${path}.${k}`);
      }
    }
  })(data, '$');
  if (raw.includes('TODO')) console.warn(`! ${relative(root, file)} 含 TODO`);
}

walk(root);

// 每个可收录的词都要在笔记本里有对应短句，短句里列的词也都得真的能收到
{
  const file = join(root, 'notebook.json');
  const words = new Set();
  (function scan(dir) {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) scan(p);
      else if (name.endsWith('.json') && p !== file) {
        const raw = readFileSync(p, 'utf8');
        for (const m of raw.matchAll(/\[\[(.+?)\]\]/g)) words.add(JSON.parse(`"${m[1]}"`));
      }
    }
  })(root);
  const rules = JSON.parse(readFileSync(file, 'utf8')).topics.flatMap((t) => t.groups.flat());
  const listed = new Set(rules.flatMap((r) => r.words));
  for (const w of words) if (!rules.some((r) => r.words.length === 1 && r.words[0] === w)) fail(file, `“${w}”没有单独的短句`);
  for (const w of listed) if (!words.has(w)) fail(file, `短句里的“${w}”在资料里收录不到`);
  for (const r of rules) if (r.text.includes('。')) fail(file, `短句不带句号：${r.text}`);
}
console.log(errors ? `共 ${errors} 个问题` : '数据校验通过');
process.exit(errors ? 1 : 0);
