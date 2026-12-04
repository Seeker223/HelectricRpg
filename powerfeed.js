/* Incrementor "Amplify" and Decrementor "Siphon" feed experiences (banner, tab name, theme, filter). */
(function () {
  const A = window.NeedApp; if (!A || !A.dmgPower || !A.pw) return;
  const root = document.documentElement, feed = document.querySelector('.feed'); if (!feed) return;
  const CFG = {
    Incrementor: { tab: 'Amplify', icon: '⚡', title: 'Amplify mode', sub: 'Your likes count extra. Boost posts you love.', only: 'Boosted by me', alt: ['rising', 'Needs a boost', (n) => n < 30], how: ['Amplify is the Incrementor feed. Your likes count extra, so it helps you find posts where a boost matters most.', 'Everything shows all posts. Boosted by me shows posts you have boosted. Needs a boost shows posts with fewer than 30 likes, where one extra like goes furthest.', 'Boosting a post lifts its like count and can be shared as a post of your own.'], key: 'boost', stat: (n) => n + ' boosts given' },
    Decrementor: { tab: 'Siphon', icon: '🧛', title: 'Siphon mode', sub: 'Dislike, steal and give. Move likes around.', only: 'Stolen from', alt: ['heavy', 'Heavy likes', (n) => n >= 60], how: ['Siphon is the Decrementor feed. You can dislike posts and move likes from one post to another.', 'Everything shows all posts. Stolen from shows posts you took a like from. Heavy likes shows posts with 60 or more likes, which have the most to give.', 'Every move can be shared as a post of your own. Be fair: Siphon is a game, so use it on public posts only.'], key: 'stolen', stat: (n) => n + ' likes taken' },
  };
  let mode = 'all', banner, tm;
  const cur = () => CFG[A.dmgPower.get()];
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const sum = (o) => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
  function paint() {
    const c = cur();
    root.classList.toggle('pf-on', !!c); root.dataset.pf = c ? A.dmgPower.get() : '';
    const tab = feed.querySelector('.feed-tab:not(.hh-tab)');
    if (tab) { if (!tab.dataset.orig) tab.dataset.orig = tab.textContent; const w = c ? c.tab : tab.dataset.orig; if (tab.textContent !== w) tab.textContent = w; }
    if (!c) { if (banner) banner.remove(); banner = null; feed.classList.remove('pf-only'); mode = 'all'; return; }
    if (!banner) banner = mk('div', 'pf-banner'); banner.replaceChildren();
    const t = mk('div', 'pf-text'); t.append(mk('b', '', c.icon + ' ' + c.title), mk('span', '', c.sub), mk('small', '', c.stat(sum(A.pw.st[c.key]))));
    const seg = mk('div', 'pf-seg');
    [['all', 'Everything'], ['mine', c.only], [c.alt[0], c.alt[1]]].forEach(([k, l]) => { const b = mk('button', 'pf-chip' + (k === mode ? ' on' : ''), l); b.type = 'button'; b.addEventListener('click', () => { mode = k; paint(); }); seg.append(b); });
    const info = mk('button', 'nb-info', 'ⓘ How it works'); info.type = 'button'; info.addEventListener('click', () => A.openSheet({ label: c.title, className: 'deep-sheet', build(panel) { const w = mk('div', 'deep-how'); w.append(mk('h3', '', c.icon + ' ' + c.title)); c.how.forEach((x) => w.append(mk('p', '', x))); panel.append(w); } }));
    banner.append(t, info, seg);
    const top = feed.querySelector('.feed-top'); if (top && banner.previousSibling !== top) top.after(banner);
    feed.classList.toggle('pf-only', mode !== 'all');
    Object.values(A.posts).forEach((p) => { if (!p.el) return; const mine = !!(A.pw.st[c.key] || {})[p.id]; const alt = c.alt[2](A.likeCount ? A.likeCount(p) : p.baseLikes); p.el.classList.toggle('pf-hit', mode === c.alt[0] ? alt : mine); });
  }
  const later = () => { clearTimeout(tm); tm = setTimeout(paint, 120); };
  ['power:changed', 'app:loaded', 'session:start', 'post:added', 'like:change'].forEach((e) => document.addEventListener(e, later));
  document.addEventListener('click', later, true);
  setTimeout(paint, 900);
})();
