import { relText } from '../core/clock.js';
import { h, richText } from '../ui/dom.js';
import { openWindow } from '../ui/window.js';
import { t } from '../core/i18n.js';
import * as S from '../core/state.js';
import { on } from '../core/events.js';
import { shell } from '../core/data.js';
import { enterIntranet } from './intranet.js';

const norm = (u) => u.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/\/+$/, '');
const who = (name) => h('span', { class: 'who' }, name, h('i', { class: 'lv' }, `Lv${shell.forum.levels[name] ?? 1}`));
const keyThread = () => shell.forum.threads.find((x) => x.key);

// 记者电脑的浏览器：地址栏 + 新闻首页 + 论坛。论坛要先看过聊天才出现（有人在群里提了一句）。
// 在地址栏输入笔记本里收录的链接，整块屏幕直接切换到基地内网。
export function openBrowser() {
  let page = 'news', thread = null, article = null, bad = '';
  const view = h('div', { class: 'bpage' });
  const tabs = h('div', { class: 'btabs' });
  const addr = h('input', { type: 'text', class: 'addr', placeholder: t('shell.addr.ph'), spellcheck: 'false', autocomplete: 'off' });
  const go = () => {
    const u = norm(addr.value);
    if (u === norm(shell.intranet.linkWord)) { addr.value = ''; return enterIntranet(); }
    if (u === norm(shell.news.url)) { page = 'news'; thread = null; article = null; bad = ''; }
    else if (u === norm(shell.forum.url) && forumOpen()) { page = 'forum'; thread = null; article = null; bad = ''; }
    else { page = 'error'; bad = addr.value.trim(); }
    render();
  };
  addr.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
  const bar = h('div', { class: 'abar' }, addr, h('button', { type: 'button', class: 'abtn', onclick: go }, t('shell.addr.go')));
  const body = h('div', {}, bar, tabs, view);

  const forumOpen = () => S.get().flags.includes('chat-read');
  const gone = () => S.get().flags.includes('post-gone');
  const tabBtn = (id, label) => h('button', {
    type: 'button', class: 'btab' + (page === id ? ' on' : ''),
    onclick: () => { page = id; thread = null; article = null; bad = ''; render(); },
  }, h('i', { class: 'tfav ' + id }), label);

  const render = () => {
    if (!forumOpen() && page === 'forum') page = 'news';
    tabs.replaceChildren(tabBtn('news', shell.news.site), forumOpen() ? tabBtn('forum', shell.forum.site) : null);
    if (page !== 'error') addr.value = page === 'news' ? shell.news.url : shell.forum.url;
    view.replaceChildren(page === 'error' ? errorPage() : page === 'news' ? newsPage() : thread ? threadPage() : forumPage());
  };

  const errorPage = () => h('div', { class: 'gone' }, h('h2', {}, t('shell.addr.err')), h('p', {}, t('shell.addr.err2', { url: bad })));

  // —— 两个网站共用一套配色（蓝色顶栏、粉色强调、白色卡片）——
  const siteHead = (name, nav, search) => h('div', { class: 'shead' },
    h('b', { class: 'slogo' }, name),
    h('div', { class: 'snav' }, nav.map((x, i) => h('span', { class: i === 0 ? 'on' : '' }, x))),
    h('span', { class: 'ssearch' }, search));
  const avt = () => h('span', { class: 'avt' });

  // —— 新闻站 ——
  const newsPage = () => {
    const N = shell.news;
    if (article) return articlePage();
    const [top, ...rest] = N.items;
    return h('div', { class: 'site news' },
      siteHead(N.site, N.nav, t('shell.news.search')),
      h('div', { class: 'swrap' },
        h('div', { class: 'smain' },
          h('div', { class: 'hero', role: 'link', onclick: (e) => { if (e.target.closest('.word')) return; article = top.id; render(); } },
            h('span', { class: 'chip' }, top.tag), h('b', {}, richText(top.title, { source: t('shell.src.news') })),
            h('span', { class: 'sub' }, `${top.source} · ${relText(top.time)} · ${top.reads}阅读`)),
          h('div', { class: 'ncards' }, rest.map((x) => h('div', { class: 'ncard' },
            h('span', { class: 'chip' }, x.tag), h('b', {}, x.title), h('span', { class: 'sub' }, `${x.source} · ${relText(x.time)}`))))),
        h('aside', { class: 'sside' },
          h('div', { class: 'scard' }, h('h4', {}, N.marketTitle),
            h('table', { class: 'market' }, N.market.map((m) => h('tr', {}, h('td', {}, m.n), h('td', {}, m.p), h('td', { class: m.d.startsWith('-') ? 'dn' : m.d === '+0.0%' ? '' : 'up' }, m.d))))),
          h('div', { class: 'scard' }, h('h4', {}, N.hotTitle),
            h('ol', { class: 'hotl' }, rest.slice(0, 6).map((x) => h('li', {}, x.title)))))));
  };

  const articlePage = () => {
    const N = shell.news, it = N.items.find((x) => x.id === article);
    return h('div', { class: 'site news' },
      siteHead(N.site, N.nav, t('shell.news.search')),
      h('div', { class: 'swrap one' }, h('div', { class: 'smain' },
        h('button', { type: 'button', class: 'tlink', onclick: () => { article = null; render(); } }, `‹ ${t('shell.back')}`),
        h('div', { class: 'scard art' },
          h('span', { class: 'chip' }, it.tag),
          h('h1', {}, richText(it.title, { source: t('shell.src.news') })),
          h('div', { class: 'sub' }, `${it.source} · ${relText(it.time)} · ${it.reads}阅读`),
          h('div', { class: 'ptext' }, richText(it.body, { source: t('shell.src.news') }))),
        h('div', { class: 'scard' }, h('h4', {}, t('shell.news.comments')),
          h('ul', { class: 'cmts' }, it.comments.map((c) => h('li', {}, avt(), h('div', {}, h('div', { class: 'sub' }, who(c.from)), h('div', {}, c.text)))))))));
  };

  // —— 论坛：首页（热门讨论 + 帖子流），只有关键帖点得进去 ——
  const visible = () => shell.forum.threads.filter((x) => !(x.key && gone()));
  const stat = (x) => `${x.replies}${t('shell.forum.discuss')}  ${x.reads}${t('shell.forum.reads')}`;
  const forumPage = () => {
    const F = shell.forum, vis = visible();
    const hot = F.hot.map((id) => vis.find((x) => x.id === id)).filter(Boolean);
    const feed = vis.filter((x) => !F.hot.includes(x.id));
    return h('div', { class: 'site forum' },
      h('div', { class: 'fhead' },
        h('b', { class: 'slogo' }, F.site),
        h('span', { class: 'ssearch' }, F.search),
        h('div', { class: 'snav' }, F.nav.map((x, i) => h('span', { class: i === 0 ? 'on' : '' }, x)))),
      h('div', { class: 'swrap one' }, h('div', { class: 'smain' },
        h('div', { class: 'hotbox' },
          h('div', { class: 'hothead' }, h('b', {}, F.hotTitle), h('span', {}, F.all)),
          hot.map((x, i) => {
            const el = h(x.key ? 'button' : 'div', { class: 'hotrow' + (x.key ? ' go' : ''), ...(x.key ? { type: 'button', onclick: () => { thread = x.id; render(); } } : {}) },
              h('i', { class: `rank r${i + 1}` }, String(i + 1)), h('span', { class: 'thumb' }),
              h('span', { class: 'hotinfo' }, h('b', {}, x.title), h('span', { class: 'sub' }, stat(x))));
            return el;
          })),
        feed.map((x) => feedCard(x)))),
      h('div', { class: 'fnav' }, ['首页', '关注', '发帖', '商城', '我的'].map((x, i) => h('span', { class: i === 0 ? 'on' : '' }, x))));
  };

  const feedCard = (x) => {
    const follow = h('button', { type: 'button', class: 'fol' }, t('shell.forum.follow'));
    follow.onclick = () => { follow.classList.toggle('on'); follow.textContent = follow.classList.contains('on') ? t('shell.forum.followed') : t('shell.forum.follow'); };
    const heart = h('button', { type: 'button', class: 'ico heart', 'aria-label': 'like' }, '♡');
    heart.onclick = () => { heart.classList.toggle('on'); heart.textContent = heart.classList.contains('on') ? '♥' : '♡'; };
    return h('div', { class: 'fcard' },
      h('div', { class: 'frow' }, avt(), h('div', { class: 'fwho' }, who(x.author), h('span', { class: 'sub' }, t('shell.forum.ago', { ago: relText(x.ago) }))), follow),
      h('b', { class: 'ftitle' }, x.title),
      h('p', { class: 'fsnip' }, x.snippet),
      h('div', { class: 'ffoot' }, h('span', { class: 'freply' }, shell.forum.replyHint), heart, h('span', { class: 'ico' }, '↩')));
  };

  // —— 论坛：关键帖详情，知乎式（问题 + 回答）——
  const threadPage = () => {
    const F = shell.forum, th = F.threads.find((x) => x.id === thread);
    const back = h('button', { type: 'button', class: 'tlink', onclick: () => { thread = null; render(); } }, `‹ ${t('shell.back')}`);
    if (!th?.key) return h('div', { class: 'site forum' }, h('div', { class: 'swrap one' }, back, h('p', {}, t('shell.thread.empty'))));
    if (gone()) return h('div', { class: 'site forum' }, h('div', { class: 'swrap one' }, back, h('p', { class: 'gone' }, th.gone)));
    const src = { source: t('shell.src.forum') };
    const answer = (r) => h('div', { class: 'scard ans' },
      h('div', { class: 'frow' }, avt(), h('div', { class: 'fwho' }, who(r.author), h('span', { class: 'sub' }, `${r.floor} 楼`))),
      h('div', { class: 'ptext' }, richText(r.text, src)),
      h('div', { class: 'afoot' }, h('span', { class: 'vote' }, `▲ 赞同 ${r.votes}`), h('span', {}, `${r.comments} 条评论`), h('span', {}, '分享'), h('span', {}, '收藏')));
    return h('div', { class: 'site forum zh' },
      h('div', { class: 'zhead' }, h('b', { class: 'slogo' }, F.site),
        h('div', { class: 'snav' }, F.nav.map((x, i) => h('span', { class: i === 0 ? 'on' : '' }, x))),
        h('span', { class: 'ssearch' }, F.search), h('span', { class: 'zlogin' }, '登录/注册')),
      h('div', { class: 'swrap' },
        h('div', { class: 'smain' }, back,
          h('div', { class: 'scard' },
            h('div', { class: 'tags' }, th.tags.map((x) => h('span', { class: 'chip' }, x))),
            h('h1', {}, th.title),
            h('div', { class: 'ptext' }, richText(th.text, src)),
            h('div', { class: 'sub' }, relText(th.time, { clamp: -2 })),
            h('div', { class: 'abtns' }, h('span', { class: 'pbtn' }, '关注问题'), h('span', { class: 'obtn' }, '写回答'), h('span', { class: 'obtn' }, '邀请回答'))),
          h('div', { class: 'allans' }, `${th.posts.length + 1} 个回答`),
          th.posts.map(answer)),
        h('aside', { class: 'sside' },
          h('div', { class: 'scard' }, h('h4', {}, '关于楼主'), h('div', { class: 'frow' }, avt(), who(th.author)),
            h('div', { class: 'stats' }, h('div', {}, h('b', {}, String(th.authorStats.answers)), '回答'), h('div', {}, h('b', {}, String(th.authorStats.posts)), '文章'), h('div', {}, h('b', {}, String(th.authorStats.followers)), '关注者'))),
          h('div', { class: 'scard' }, h('h4', {}, '相关问题'),
            h('ul', { class: 'rel' }, visible().filter((x) => !x.key).slice(0, 5).map((x) => h('li', {}, x.title)))))));
  };

  const w = openWindow({ id: 'browser', title: t('shell.app.browser'), body, kind: 'flat', className: 'browser', width: 860, onClose: () => off() });
  const off = on('state', () => { if (w.el.isConnected) render(); });
  render();
}
