/* Necromancer experience: the Deep Feed. Deleted posts (DMG-deleted, never OD-erased) from other people appear among normal posts.
   Filters: depth (fresh / cold) and tag. Public reshare needs the owner's consent. Only Necromancers get it. All entries are fictional samples. */
(function () {
  const A = window.NeedApp; if (!A || !A.dmgPower) return;
  const root = document.documentElement;
  const feed = document.querySelector('.feed'); if (!feed) return;
  const SAMPLES = [
    { text: 'I should have said it to her face. Typing it here is easier.', ago: 3, tag: 'Confession', consent: 'ask' },
    { text: 'Who else is tired of fuel price gist? Delete after you read.', ago: 7, tag: 'Rant', consent: 'open' },
    { text: 'Our guild plan for Saturday: we hit Ikeja at 9pm, tell nobody.', ago: 26, tag: 'Guild secret', consent: 'ask' },
    { text: 'lol ok good morning', ago: 30, tag: 'Random', consent: 'open' },
    { text: 'Three years of voice notes. I was not ready to let go.', ago: 52, tag: 'Memory', consent: 'ask' },
    { text: 'My business almost closed this month. Nobody knows.', ago: 70, tag: 'Confession', consent: 'ask' },
    { text: 'Hot take: jollof from the street beats any restaurant. Fight me.', ago: 96, tag: 'Rant', consent: 'open' },
    { text: 'First photo of the old shop before it closed. I miss it.', ago: 150, tag: 'Memory', consent: 'ask' },
    { text: 'Reminder to self: save for the Virtualverse city plot.', ago: 200, tag: 'Random', consent: 'open' },
  ];
  const TAGS = ['All tags', 'Confession', 'Rant', 'Guild secret', 'Memory', 'Random'];
  const DEPTHS = [['all', 'Any depth'], ['fresh', 'Fresh · under 24h'], ['cold', 'Cold · older']];
  const CKEY = 'need.deepConsent';
  const cget = () => { try { return JSON.parse(localStorage.getItem(CKEY) || '{}'); } catch (e) { return {}; } };
  const cset = (v) => { try { localStorage.setItem(CKEY, JSON.stringify(v)); } catch (e) {} };
  let depth = 'all', tag = 'All tags';
  const view = () => SAMPLES.map((x, i) => [x, i]).filter(([x]) => (depth === 'all' || (depth === 'fresh' ? x.ago < 24 : x.ago >= 24)) && (tag === 'All tags' || x.tag === tag));
  const isNecro = () => A.dmgPower.get() === 'Necromancer';
  let mode = 'all', prevTheme = null, banner, tm;
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const agoTxt = (h) => (h < 24 ? h + 'h ago' : Math.round(h / 24) + 'd ago');

  function ghost(s, i) {
    const idx = i;
    const ids = Object.keys(A.people).filter((k) => k !== 'me'); const who = A.people[ids[(i * 3 + 1) % ids.length]];
    const el = mk('article', 'Post necro-ghost');
    const top = mk('div', 'ng-top'); const av = mk('img', 'avatar ng-av'); av.src = who.avatar; av.alt = '';
    const meta = mk('div', 'ng-meta'); meta.append(mk('b', '', who.name), mk('span', '', '@' + who.handle + ' · deleted ' + agoTxt(s.ago)));
    top.append(av, meta, mk('span', 'ng-ribbon', '⚰ Deleted'));
    const body = mk('p', 'ng-text', s.text);
    const foot = mk('div', 'ng-foot'); foot.append(mk('span', 'ng-tag', s.tag));
    const st = () => (s.consent === 'open' ? 'granted' : cget()[idx] || 'none');
    const share = () => { const c = st(); if (c === 'granted') { if (window.NeedShare) window.NeedShare.publishDeleted(s, who); } else ask(); };
    const ask = () => {
      const c = st(); if (c === 'asked') return A.toast('Waiting for ' + who.name + ' to answer');
      if (c === 'declined') return A.toast(who.name + ' declined. This stays in the Deep Feed.');
      const m = cget(); m[idx] = 'asked'; cset(m); A.toast('Request sent to ' + who.name); paintBtn();
      setTimeout(() => { const n = cget(); n[idx] = idx % 2 === 0 ? 'granted' : 'declined'; cset(n); A.toast(idx % 2 === 0 ? who.name + ' allowed sharing. You can reshare now.' : who.name + ' declined. This stays in the Deep Feed.'); paintBtn(); }, 3500);
    };
    const pubBtn = mk('button', 'ng-btn pub'); pubBtn.type = 'button'; pubBtn.addEventListener('click', share);
    const badge = mk('span', 'ng-consent');
    const paintBtn = () => { const c = st(); pubBtn.textContent = c === 'granted' ? '📢 Reshare publicly' : c === 'asked' ? '⏳ Waiting for owner' : c === 'declined' ? '🚫 Owner declined' : '🙏 Ask owner to share'; pubBtn.disabled = c === 'declined'; pubBtn.classList.toggle('pub', c === 'granted'); badge.textContent = c === 'granted' ? '✓ Owner allows sharing' : c === 'declined' ? '✕ Owner said no' : 'Needs owner consent'; badge.className = 'ng-consent ' + c; };
    const keep = mk('button', 'ng-btn', '🗝 Keep as artifact'); keep.type = 'button'; keep.addEventListener('click', () => A.toast('Saved to your DMG artifacts (demo)'));
    foot.append(keep, pubBtn); paintBtn(); foot.after(badge);
    const P = { like: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.600-7 10-7 10z"/>', bolt: '<path d="M13 3 5 13h6l-1 8 8-10h-6z"/>', com: '<path d="M4 5h16v11H9l-5 4z"/>', rs: '<path d="M4 9V7h13l-3-3m6 11v2H7l3 3"/>', send: '<path d="M21 3 3 11l7 2 2 7z"/>', save: '<path d="M6 3h12v18l-6-4-6 4z"/>' };
    const icons = mk('div', 'ng-icons');
    [['like', 'Like', () => A.toast('Liked')], ['bolt', 'Boost', () => A.toast('Boosted')], ['com', 'Comment', () => A.toast('Comments open on shared posts')], ['rs', 'Reshare', () => share()], ['send', 'Send', () => A.toast('Link copied')], ['save', 'Save', () => A.toast('Saved')]].forEach(([k, l, f]) => {
      const b = mk('button', 'ng-ic' + (k === 'save' ? ' save' : '')); b.type = 'button'; b.setAttribute('aria-label', l); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + P[k] + '</svg>';
      b.addEventListener('click', () => { if (k === 'like' || k === 'save' || k === 'bolt') b.classList.toggle('on'); f(); }); icons.append(b);
    });
    el.append(top, body, icons, foot, mk('small', 'ng-fine', 'Fictional sample. Real deleted posts must only be made public with the owner’s consent.'));
    return el;
  }
  function explain() {
    A.openSheet({ label: 'How the Deep Feed works', className: 'deep-sheet', build(panel) {
      const w = mk('div', 'deep-how');
      const sec = (t, x) => { const d = mk('div', 'dh-sec'); d.append(mk('h4', '', t), mk('p', '', x)); w.append(d); };
      w.append(mk('h3', '', '🗝 Deep Feed'));
      sec('What it is', 'A second layer of Hender that only Necromancers can enter. Posts that people deleted with DMG, instead of erasing them for good, rest in the Graveyard. In the Deep Feed they rise back into your feed and sit between normal posts.');
      sec('What you will see', 'Posts that owners DMG-deleted, with who posted them, how long ago they were deleted, and a tag such as Confession, Rant, Guild secret, Memory or Random.');
      sec('What you will never see', 'Anything erased with OD (erase for good), private messages, and posts the owner marked private. If it was erased for good, it is gone for Necromancers too.');
      sec('Depth', 'Fresh posts were deleted in the last 24 hours. Cold posts are older. Use the depth and tag filters to dive where you want.');
      sec('Consent', 'You can read deleted posts in the Deep Feed, but you can only make one public after the owner says yes. Some owners allow sharing when they delete. For the rest, tap Ask owner to share and wait for their answer. If they decline, it stays in the Deep Feed.');
      sec('Public reshare', 'A shared deleted post becomes a normal post that every power can see. It carries a Deleted badge and a note that a Necromancer shared it.');
      sec('Demo note', 'The posts here are fictional samples so you can try the feature. Owners’ answers are simulated.');
      panel.append(w);
    } });
  }
  function paintBanner() {
    if (!banner) { banner = mk('div', 'necro-banner'); }
    banner.replaceChildren();
    const t = mk('div', 'nb-text'); t.append(mk('b', '', '🗝 Deep Feed'), mk('span', '', 'Deleted posts rise into your feed like normal ones. Only Necromancers can enter.'), mk('small', 'nb-count', view().length + ' deleted posts in range'));
    const info = mk('button', 'nb-info', 'ⓘ How it works'); info.type = 'button'; info.addEventListener('click', explain);
    const seg = mk('div', 'nb-seg');
    [['all', 'Everything'], ['dead', 'Deleted only']].forEach(([k, l]) => { const b = mk('button', 'nb-chip' + (k === mode ? ' on' : ''), l); b.type = 'button'; b.dataset.k = k; b.addEventListener('click', () => { mode = k; layout(); }); seg.append(b); });
    const dseg = mk('div', 'nb-seg nb-scroll');
    DEPTHS.forEach(([k, l]) => { const b = mk('button', 'nb-chip small' + (k === depth ? ' on' : ''), l); b.type = 'button'; b.addEventListener('click', () => { depth = k; layout(); }); dseg.append(b); });
    const tseg = mk('div', 'nb-seg nb-scroll');
    TAGS.forEach((k) => { const b = mk('button', 'nb-chip small' + (k === tag ? ' on' : ''), k); b.type = 'button'; b.addEventListener('click', () => { tag = k; layout(); }); tseg.append(b); });
    banner.append(t, info, seg, dseg, tseg);
    return banner;
  }
  function layout() {
    feed.querySelectorAll('.necro-ghost').forEach((e) => e.remove());
    root.classList.toggle('necro-on', isNecro());
    const tab = feed.querySelector('.feed-tab:not(.hh-tab)'); 
    if (tab && !tab.dataset.orig) tab.dataset.orig = tab.textContent;
    if (tab) { const w = isNecro() ? 'Deep Feed' : tab.dataset.orig; if (tab.textContent !== w) tab.textContent = w; }
    if (!isNecro()) { if (banner) banner.remove(); feed.classList.remove('necro-dead'); return; }
    const top = feed.querySelector('.feed-top'); if (top) { paintBanner(); if (banner !== top.nextSibling) top.after(banner); }
    feed.classList.toggle('necro-dead', mode === 'dead');
    const V = view(); if (mode === 'dead') { let at = banner; V.forEach(([x, k]) => { const g = ghost(x, k); at.after(g); at = g; }); return; }
    const posts = [...feed.querySelectorAll(':scope > .Post:not(.necro-ghost)')];
    let n = 0; posts.forEach((p, i) => { if (i % 2 === 1 && n < V.length) { p.after(ghost(V[n][0], V[n][1])); n++; } });
    if (n < V.length) { const end = feed.querySelector('#feed-end'); for (; n < V.length; n++) end ? end.before(ghost(V[n][0], V[n][1])) : feed.append(ghost(V[n][0], V[n][1])); }
  }
  function theme() {
  }
  const go = () => { theme(); layout(); };
  const later = () => { clearTimeout(tm); tm = setTimeout(go, 120); };
  ['power:changed', 'app:loaded', 'session:start', 'post:added', 'post:removed', 'feed:refilter'].forEach((e) => document.addEventListener(e, later));
  setTimeout(go, 900);
})();
