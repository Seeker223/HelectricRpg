/* Necromancer experience: the feed becomes "The Deep" and deleted posts from others appear among normal posts.
   Only Necromancers get it. All entries are fictional samples. */
(function () {
  const A = window.NeedApp; if (!A || !A.dmgPower) return;
  const root = document.documentElement;
  const feed = document.querySelector('.feed'); if (!feed) return;
  const SAMPLES = [
    { text: 'I should have said it to her face. Typing it here is easier.', ago: 3, tag: 'Confession' },
    { text: 'Who else is tired of fuel price gist? Delete after you read.', ago: 7, tag: 'Rant' },
    { text: 'Our guild plan for Saturday: we hit Ikeja at 9pm, tell nobody.', ago: 26, tag: 'Guild secret' },
    { text: 'lol ok good morning', ago: 30, tag: 'Random' },
    { text: 'Three years of voice notes. I was not ready to let go.', ago: 52, tag: 'Memory' },
    { text: 'My business almost closed this month. Nobody knows.', ago: 70, tag: 'Confession' },
  ];
  const isNecro = () => A.dmgPower.get() === 'Necromancer';
  let mode = 'all', prevTheme = null, banner, tm;
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const agoTxt = (h) => (h < 24 ? h + 'h ago' : Math.round(h / 24) + 'd ago');

  function ghost(s, i) {
    const ids = Object.keys(A.people).filter((k) => k !== 'me'); const who = A.people[ids[(i * 3 + 1) % ids.length]];
    const el = mk('article', 'Post necro-ghost');
    const top = mk('div', 'ng-top'); const av = mk('img', 'avatar ng-av'); av.src = who.avatar; av.alt = '';
    const meta = mk('div', 'ng-meta'); meta.append(mk('b', '', who.name), mk('span', '', '@' + who.handle + ' · deleted ' + agoTxt(s.ago)));
    top.append(av, meta, mk('span', 'ng-ribbon', '⚰ Deleted'));
    const body = mk('p', 'ng-text', s.text);
    const foot = mk('div', 'ng-foot'); foot.append(mk('span', 'ng-tag', s.tag));
    const bs = [['🕯 Light a candle', () => { A.toast('🕯 Candle lit. They will never know.'); }], ['🗝 Keep as artifact', () => { A.toast('Saved to your DMG artifacts (demo)'); }]];
    bs.forEach(([l, f]) => { const b = mk('button', 'ng-btn', l); b.type = 'button'; b.addEventListener('click', f); foot.append(b); });
    el.append(top, body, foot, mk('small', 'ng-fine', 'Fictional sample. Real deleted posts will show only with the owner’s consent.'));
    return el;
  }
  function paintBanner() {
    if (!banner) {
      banner = mk('div', 'necro-banner');
      const t = mk('div', 'nb-text'); t.append(mk('b', '', '🗝 You are in The Deep'), mk('span', '', 'Deleted posts show here like normal ones. Only Necromancers see this.'));
      const seg = mk('div', 'nb-seg');
      [['all', 'Everything'], ['dead', 'Deleted only']].forEach(([k, l]) => { const b = mk('button', 'nb-chip' + (k === mode ? ' on' : ''), l); b.type = 'button'; b.dataset.k = k; b.addEventListener('click', () => { mode = k; seg.querySelectorAll('.nb-chip').forEach((c) => c.classList.toggle('on', c.dataset.k === k)); layout(); }); seg.append(b); });
      banner.append(t, seg);
    }
    return banner;
  }
  function layout() {
    feed.querySelectorAll('.necro-ghost').forEach((e) => e.remove());
    root.classList.toggle('necro-on', isNecro());
    const tab = feed.querySelector('.feed-tab:not(.hh-tab)'); 
    if (tab && !tab.dataset.orig) tab.dataset.orig = tab.textContent;
    if (tab) { const w = isNecro() ? 'The Deep' : tab.dataset.orig; if (tab.textContent !== w) tab.textContent = w; }
    if (!isNecro()) { if (banner) banner.remove(); feed.classList.remove('necro-dead'); return; }
    const top = feed.querySelector('.feed-top'); if (top && banner !== top.nextSibling) top.after(paintBanner());
    feed.classList.toggle('necro-dead', mode === 'dead');
    if (mode === 'dead') { let at = banner; SAMPLES.forEach((x, k) => { const g = ghost(x, k); at.after(g); at = g; }); return; }
    const posts = [...feed.querySelectorAll(':scope > .Post:not(.necro-ghost)')];
    let n = 0; posts.forEach((p, i) => { if (i % 2 === 1 && n < SAMPLES.length) { p.after(ghost(SAMPLES[n], n)); n++; } });
    if (n < SAMPLES.length) { const end = feed.querySelector('#feed-end'); for (; n < SAMPLES.length; n++) end ? end.before(ghost(SAMPLES[n], n)) : feed.append(ghost(SAMPLES[n], n)); }
  }
  function theme() {
    if (isNecro()) { if (prevTheme === null) prevTheme = root.dataset.theme || 'light'; root.dataset.theme = 'dark'; }
    else if (prevTheme !== null) { root.dataset.theme = prevTheme; prevTheme = null; }
  }
  const go = () => { theme(); layout(); };
  const later = () => { clearTimeout(tm); tm = setTimeout(go, 120); };
  ['power:changed', 'app:loaded', 'session:start', 'post:added', 'post:removed', 'feed:refilter'].forEach((e) => document.addEventListener(e, later));
  setTimeout(go, 900);
})();
