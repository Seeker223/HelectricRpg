/*
 * Powers + Goldlike (demo, localStorage key need.powers).
 *  - Like and Goldlike are thumbs-up emoji. Goldlike is bought by the sender and earns the receiver $1.
 *  - Incrementor: every tap on 👍 adds one more like (first tap likes, next taps increment).
 *  - Decrementor: tap 🧛 Steal to take one like from someone's post into your stash, tap 🎁 Give to drop one on a post.
 *  - Necromancer: opens The Gate in DMG (see dmg.js).
 *  - Test switch: the power chip in the feed (or the pill inside DMG) switches power for testing.
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A || !A.dmgPower) return;
  const { h, store, toast } = A;
  const feed = document.querySelector('.feed');
  if (!feed) return;

  const st = Object.assign({ gold: 0, offer: false, stash: 0, adj: {}, boost: {}, stolen: {}, goldOn: {}, disliked: {}, sentTotal: 0 }, store.get('powers', null) || {});
  const save = () => store.set('powers', st);

  const POWERS = [
    { name: 'Incrementor', icon: '⚡', how: 'Tap 👍 again and again. Every tap adds one more like to the post.' },
    { name: 'Decrementor', icon: '🧛🏾', how: 'Tap the dislike bolt to steal a like into your stash. Then tap 👍 on another post to give it.' },
    { name: 'Necromancer', icon: '👁️', how: 'Opens The Gate in DMG: peek at what other people deleted.' },
    { name: 'Mortal', icon: '🧍', how: 'No power. One like per post, like everybody else.' }
  ];
  const current = () => A.dmgPower.get() || 'Mortal';
  const info = () => POWERS.find((x) => x.name === current()) || POWERS[3];
  const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const dislikeCount = (p) => (p.mine ? 0 : hash(p.id + 'd') % 5) + (st.disliked[p.id] ? 1 : 0);
  const goldCount = (p) => (p.mine ? 0 : hash(p.id) % 9) + (st.goldOn[p.id] || 0);
  const postOf = (el) => { const root = el.closest('.Post'); return root ? Object.values(A.posts).find((x) => x.el === root) : null; };

  /* ---------- helpers ---------- */
  function floatText(btn, text, cls) {
    const f = h('span', { class: 'pw-float ' + (cls || ''), 'aria-hidden': 'true', text });
    btn.append(f);
    setTimeout(() => f.remove(), 800);
  }
  function persist(p) { if (p.mine) A.persistMyPosts(); else save(); }
  function adjust(p, delta, key) {
    p.extraLikes = (p.extraLikes || 0) + delta;
    if (!p.mine) st.adj[p.id] = (st.adj[p.id] || 0) + delta;
    if (key) st[key][p.id] = (st[key][p.id] || 0) + 1;
    persist(p); save();
    if (delta > 0 && A.grid) A.grid.energy(1, current() === 'Incrementor' ? 'Incrementor amplification' : 'Power-assisted interaction');
    A.updateCounts(p.id);
    paintPost(p); if (typeof paintStrap === 'function') paintStrap();
  }
  function paintPost(p) {
    const g = p.el.querySelector('.gcount'); if (g) g.textContent = A.fmt(goldCount(p));
    const dbtn = p.el.querySelector('.act-dislike');
    if (dbtn) { dbtn.classList.toggle('disliked', !!st.disliked[p.id]); dbtn.setAttribute('aria-pressed', String(!!st.disliked[p.id])); dbtn.querySelector('.dcount').textContent = A.fmt(dislikeCount(p)); }
    const t = p.el.querySelector('.pw-tag');
    if (t) {
      const up = st.boost[p.id] || 0, down = st.stolen[p.id] || 0;
      t.textContent = [up ? '⚡+' + up : '', down ? '🧛−' + down : ''].filter(Boolean).join(' ');
      t.hidden = !t.textContent;
    }
  }

  /* ---------- decorate each post: Goldlike, Steal, Give buttons ---------- */
  function decorate(p) {
    if (!p || !p.el || p.el.querySelector('.act-gold')) return;
    const row = p.el.querySelector('.icon'); if (!row) return;
    if (!p._adj && !p.mine && st.adj[p.id]) { p._adj = true; p.extraLikes = (p.extraLikes || 0) + st.adj[p.id]; A.updateCounts(p.id); }
    const like = row.querySelector('.act-like');
    const dis = h('button', { type: 'button', class: 'act act-dislike', 'aria-pressed': 'false', 'aria-label': 'Dislike' },
      h('span', { class: 'act-label', text: 'dislike' }), h('span', { class: 'count dcount', text: '0' }));
    const gold = h('button', { type: 'button', class: 'act act-gold', 'aria-label': 'Goldlike: send $1 to the creator' },
      h('span', { class: 'act-label', text: 'gold' }), h('span', { class: 'count gcount', text: A.fmt(goldCount(p)) }));
    const tag = h('span', { class: 'pw-tag', hidden: true });
    like.after(dis);
    const top = p.el.querySelector('.post_top'), more = top && top.querySelector('.post_more');
    gold.classList.add('pw-gold-top');
    if (more) top.insertBefore(gold, more); else like.after(gold);
    row.append(tag);
    /* Necromancer: peek badge on posts whose author has deleted things */
    const peek = h('button', { type: 'button', class: 'pw-peek', 'aria-label': 'Peek in The Gate', hidden: true, text: '👁️' });
    peek.addEventListener('click', (e) => { e.stopPropagation(); if (A.openDMG) A.openDMG('gate'); });
    if (more) top.insertBefore(peek, gold); else row.append(peek);
    p._peek = peek;
    if (!p.mine) { const n = hash(p.id + 'x') % 4; if (n) { peek.dataset.n = n; peek.textContent = '👁️ ' + n; } }
    dis.addEventListener('click', () => { if (current() === 'Decrementor') doSteal(p, dis); else toggleDislike(p, dis); });
    gold.addEventListener('click', () => sendGold(p, gold));
    paintPost(p);
  }
  const decorateAll = () => Object.values(A.posts).forEach(decorate);
  decorateAll();
  let raf = 0;
  new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; decorateAll(); }); }).observe(feed, { childList: true, subtree: true });
  document.addEventListener('post:added', decorateAll);

  /* ---------- Dislike: inverted lightning, toggles, and clears your like ---------- */
  function toggleDislike(p, btn) {
    if (st.disliked[p.id]) delete st.disliked[p.id];
    else {
      st.disliked[p.id] = true;
      if (A.liked[p.id]) {
        delete A.liked[p.id]; store.set('liked', A.liked); A.updateCounts(p.id);
        document.dispatchEvent(new CustomEvent('like:change', { detail: { id: p.id, on: false } }));
      }
      btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
    }
    save(); paintPost(p);
  }
  document.addEventListener('like:change', (e) => {
    const d = e.detail || {};
    if (d.on && st.disliked[d.id]) { delete st.disliked[d.id]; save(); const p = A.posts[d.id]; if (p) paintPost(p); }
  });

  /* ---------- Incrementor: tap to add one like per tap ---------- */
  feed.addEventListener('click', (e) => {
    const btn = e.target.closest('.act-like');
    if (btn && current() === 'Decrementor' && st.stash > 0) {
      const q = postOf(btn); if (!q) return;
      e.stopPropagation(); doGive(q, btn); return;
    }
    if (!btn || current() !== 'Incrementor') return;
    const p = postOf(btn); if (!p) return;
    e.stopPropagation();
    if (!A.liked[p.id]) {
      A.liked[p.id] = true; store.set('liked', A.liked); A.updateCounts(p.id);
      document.dispatchEvent(new CustomEvent('like:change', { detail: { id: p.id, on: true } }));
    } else {
      adjust(p, 1, 'boost');
    }
    btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
    floatText(btn, '+1', 'up');
  }, true);

  /* ---------- Decrementor: tap to steal, tap to give ---------- */
  function doSteal(p, btn) {
    if (p.mine) return toast('Pick someone else’s post to steal from.');
    if (A.likeCount(p) < 1) return toast('Nothing to steal here yet.');
    adjust(p, -1, 'stolen');
    st.stash += 1; save(); paintChips();
    floatText(btn, '−1', 'down');
    const who = A.people[p.author];
    toast('🧛 Stole 1 like. Tap 👍 elsewhere to give it. @' + (who ? who.handle : 'they') + ' will see the trace.');
  }
  function doGive(p, btn) {
    if (st.stash < 1) return toast('Steal a like first, then give it away.');
    st.stash -= 1;
    adjust(p, 1, 'boost');
    paintChips();
    floatText(btn, '+1', 'up');
  }

  /* ---------- Goldlike: sender buys, receiver earns $1 ---------- */
  function sendGold(p, btn) {
    if (p.mine) return toast('You can’t Goldlike your own post.');
    if (st.gold < 1) return openWallet();
    st.gold -= 1; st.sentTotal += 1;
    st.goldOn[p.id] = (st.goldOn[p.id] || 0) + 1;
    save(); paintPost(p); paintChips();
    btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop');
    floatText(btn, '$1', 'gold');
    const who = A.people[p.author];
    toast('Goldlike sent. @' + (who ? who.handle : 'creator') + ' earns $1.00');
  }
  const PACKS = [['1 Goldlike', 1, '$1.00'], ['5 Goldlikes', 5, '$4.50'], ['10 Goldlikes', 10, '$8.00'], ['50 Goldlikes', 50, '$35.00']];
  function openWallet() {
    A.openSheet({
      label: 'Goldlike wallet',
      className: 'pw-sheet',
      build(panel, api) {
        const bal = h('b', { class: 'pw-bal', text: String(st.gold) });
        panel.append(
          h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Goldlikes' })),
          h('div', { class: 'sheet-body' },
            h('div', { class: 'pw-wallet' }, h('span', { class: 'pw-wallet-ico', 'aria-hidden': 'true', text: '👍' }), h('div', {}, bal, h('span', { text: ' Goldlikes in your wallet' }))),
            h('p', { class: 'pw-note', text: 'You buy a Goldlike, then send it. The creator earns $1 the moment you tap. You have sent ' + st.sentTotal + ' so far.' }),
            h('div', { class: 'pw-packs' }, PACKS.map(([label, n, price]) => h('button', { type: 'button', class: 'pw-pack',
              onclick: () => { st.gold += n; save(); bal.textContent = String(st.gold); paintChips(); paintHub(); toast('Demo top-up: +' + n + ' (no real payment)'); } },
              h('b', { text: label }), h('span', { text: price })))),
            h('p', { class: 'pw-note', text: 'Demo only. Real payments would go through Paystack, Flutterwave or Stripe.' })));
      }
    });
  }

  /* ---------- power switcher (testing) ---------- */
  function openPowerSwitch() {
    A.openSheet({
      label: 'Test powers',
      className: 'pw-sheet',
      build(panel, api) {
        panel.append(
          h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: '🧪 Test powers' }), h('p', { class: 'dmg-sub', text: 'Testing switch. In the real app Hender picks your power.' })),
          h('div', { class: 'sheet-body' }, POWERS.map((x) => h('button', {
            type: 'button', class: 'pw-card' + (x.name === current() ? ' on' : ''),
            onclick: () => { A.dmgPower.set(x.name); api.close(); toast(x.icon + ' You are now ' + (x.name === 'Mortal' ? 'a Mortal' : 'a ' + x.name)); }
          }, h('span', { class: 'pw-card-ico', 'aria-hidden': 'true', text: x.icon }),
            h('span', { class: 'pw-card-text' }, h('b', { text: x.name }), h('span', { text: x.how })),
            x.name === current() ? h('span', { class: 'pw-card-on', text: 'Active' }) : null)),
          h('button', { type: 'button', class: 'dmg-cancel', onclick: () => { st.stash = 0; st.gold = 0; st.offer = false; save(); paintChips(); paintHub(); api.close(); toast('Stash and wallet reset'); } }, 'Reset stash and wallet')));
      }
    });
  }
  A.openPowerSwitch = openPowerSwitch;
  A.menuExtras.push({ label: '🧪 Test powers', fn: openPowerSwitch }, { label: '👍 Goldlike wallet', count: () => st.gold, fn: openWallet });

  /* ---------- chips in the feed tool row ---------- */
  const powerChip = h('button', { type: 'button', class: 'tool-chip pw-chip', onclick: openPowerSwitch });
  const goldChip = h('button', { type: 'button', class: 'tool-chip pw-gold-chip', onclick: openWallet });
  const stashChip = h('button', { type: 'button', class: 'tool-chip pw-stash-chip', onclick: () => toast('Your stash holds ' + st.stash + ' stolen like' + (st.stash === 1 ? '' : 's') + '. Tap 👍 on a post to give one.') });
  function paintChips() {
    const x = info();
    powerChip.replaceChildren(h('span', { 'aria-hidden': 'true', text: x.icon }), ' ' + x.name + ' ▾');
    goldChip.replaceChildren(h('span', { 'aria-hidden': 'true', text: '👍' }), ' ' + st.gold);
    stashChip.replaceChildren(h('span', { 'aria-hidden': 'true', text: '🧛' }), ' Stash ' + st.stash);
    stashChip.hidden = current() !== 'Decrementor';
  }
  const row = document.querySelector('.tool-row');
  if (row) { const d = row.querySelector('.dmg-chip'); if (d) d.after(powerChip, goldChip, stashChip); else row.prepend(powerChip, goldChip, stashChip); }
  paintChips();
  document.documentElement.dataset.power = A.dmgPower.get() || '';
  document.addEventListener('power:changed', () => { document.documentElement.dataset.power = A.dmgPower.get() || ''; paintChips(); paintHub(); });

  /* ---------- Hender official offer + personal power strap, top of the feed ---------- */
  const hender = A.people['a-helectric'];
  const offerCard = h('div', { class: 'pw-offer' });
  const strap = h('div', { class: 'pw-strap' });
  function paintOffer() {
    offerCard.replaceChildren(
      h('img', { class: 'pw-offer-av', src: hender.avatar, alt: '' }),
      h('div', { class: 'pw-offer-text' },
        h('b', { text: hender.name + ' ' }, h('span', { class: 'pw-verified', text: '✔' })),
        h('span', { text: st.offer ? 'Claimed. 1 Goldlike is in your wallet. Send it to a post you love.' : '🎁 Welcome gift: 1 free Goldlike, on us. Send it to a creator and they earn $1.' })),
      st.offer
        ? h('button', { type: 'button', class: 'pw-offer-btn done', onclick: openWallet }, '👍 ' + st.gold)
        : h('button', { type: 'button', class: 'pw-offer-btn', onclick: claimOffer }, 'Claim 👍'));
  }
  function claimOffer() {
    if (st.offer) return;
    st.offer = true; st.gold += 1; save(); paintChips(); paintHub();
    offerCard.classList.add('pop'); setTimeout(() => offerCard.classList.remove('pop'), 600);
    toast('👍 1 Goldlike from Helectric Hender added to your wallet');
    if (A.pushNotification) A.pushNotification({ type: 'system', who: 'a-helectric', text: 'sent you 1 Goldlike. Spend it on a post you love.' });
  }
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  function paintStrap() {
    const c = current();
    const stat = (n, label) => h('div', { class: 'pw-stat' }, h('b', { text: String(n) }), h('span', { text: label }));
    const btn = (label, fn) => h('button', { type: 'button', class: 'pw-strap-btn', onclick: fn }, label);
    let title, tip, stats = [], action = null;
    if (c === 'Incrementor') {
      title = '⚡ Incrementor'; tip = 'Tap 👍 on any post again and again. Every tap adds one more like.';
      stats = [stat(sum(st.boost), 'boosts'), stat(Object.keys(st.boost).length, 'posts')];
    } else if (c === 'Decrementor') {
      title = '🧛🏾 Decrementor'; tip = 'Tap the dislike bolt to steal a like. With a stash, tap 👍 on another post to give it.';
      stats = [stat(st.stash, 'stash'), stat(sum(st.stolen), 'stolen')];
    } else if (c === 'Necromancer') {
      title = '👁️ Necromancer'; tip = 'Posts with a 👁️ badge have things their authors deleted. Peek in The Gate.';
      action = btn('Open The Gate', () => A.openDMG && A.openDMG('gate'));
    } else {
      title = '🧍 Mortal'; tip = 'One like per post, like everybody else. Powers are given by Hender.';
      action = btn('Try a power', openPowerSwitch);
    }
    strap.replaceChildren(h('div', { class: 'pw-strap-main' }, h('b', { text: title }), h('span', { text: tip })), h('div', { class: 'pw-strap-side' }, ...stats, action));
    Object.values(A.posts).forEach((p) => { if (p._peek) p._peek.hidden = !(c === 'Necromancer' && p._peek.dataset.n); });
  }
  function paintHub() { paintOffer(); paintStrap(); }
  const anchor = feed.querySelector('.feed-top');
  if (anchor) { anchor.after(strap); anchor.after(offerCard); }
  paintHub();
  const _repaint = () => setTimeout(paintStrap, 0);
  ['like:change', 'post:added'].forEach((t) => document.addEventListener(t, _repaint));

  /* ---------- random posts from other users, mixed into For you and Following ---------- */
  const TEXTS = ['Jollof debate again today. Party jollof or smoky jollof? Pick a side 🍚','Light just came back after 6 hours. Small victories 💡','Shipped my first mini app today. Nervous but proud 🚀','Lagos traffic taught me patience and podcasts 🎧','Anyone else learning to code on their phone? Share your setup 📱','Morning gist: what are you building this week?','Just finished a 5km run at Tafawa Balewa Square. Legs are gone 😅','Small business owners, how do you price your work? Honest answers please','Reading about APE puzzles tonight. Who is solving with me? 🧩','Quote of the day: delete no mean gone 💀','New cover design, tell me what you think 🎨','Abuja weather is on another level today ☀️','Weekend plan: rest, suya, repeat 🍢','Who else got a Goldlike this week? 👍','Coding in Yoruba comments is underrated','Campus life update: assignments finished, sleep not found 😴'];
  const people = Object.values(A.people).filter((x) => x.id !== 'me' && !x.author);
  function addRandomPosts(n) {
    const pool = TEXTS.slice().sort(() => Math.random() - 0.5);
    for (let i = 0; i < n && i < pool.length; i++) {
      const who = people[Math.floor(Math.random() * people.length)];
      const p = A.addPost({ id: 'r' + Date.now().toString(36) + i, author: who.id, date: new Date(Date.now() - (i * 17 + 5) * 60000), text: pool[i], baseLikes: 2 + Math.floor(Math.random() * 120) }, { position: 'start' });
      p.rand = true;
    }
    document.dispatchEvent(new CustomEvent('feed:refilter'));
  }
  if (people.length) addRandomPosts(8);

  /* ---------- wire powers + Goldlike into every profile ---------- */
  const prevExtras = A.profileExtras;
  A.profileExtras = (person) => {
    const base = prevExtras ? prevExtras(person) : null;
    const box = base || h('div', { class: 'profile-extras' });
    if (person.id === 'me') {
      box.append(
        h('button', { type: 'button', class: 'link-btn pw-prof', onclick: openPowerSwitch }, info().icon + ' ' + current() + ' ▾'),
        h('button', { type: 'button', class: 'link-btn pw-prof', onclick: openWallet }, '👍 ' + st.gold + ' Goldlike' + (st.gold === 1 ? '' : 's') + ' · sent ' + st.sentTotal));
      return box;
    }
    if (person.id === 'a-ai') return base;
    const mine = Object.values(A.posts).filter((x) => x.author === person.id);
    const given = mine.reduce((n, x) => n + (st.goldOn[x.id] || 0), 0);
    const btn = h('button', { type: 'button', class: 'link-btn pw-prof', onclick: () => {
      if (st.gold < 1) return openWallet();
      st.gold -= 1; st.sentTotal += 1;
      const target = mine[0]; if (target) st.goldOn[target.id] = (st.goldOn[target.id] || 0) + 1;
      save(); paintChips(); paintHub(); mine.forEach(paintPost);
      btn.textContent = '👍 Goldlike sent · $1 to @' + person.handle;
      toast('Goldlike sent. @' + person.handle + ' earns $1.00');
    } }, '👍 Send Goldlike' + (given ? ' · you sent ' + given : ''));
    box.append(btn);
    if (current() === 'Necromancer') box.append(h('button', { type: 'button', class: 'link-btn pw-prof', onclick: () => A.openDMG && A.openDMG('gate') }, '👁️ Peek at deleted'));
    return box;
  };

  A.pw = { st, current, info, POWERS, PACKS, openWallet, openPowerSwitch, commit: () => { save(); paintChips(); paintHub(); Object.values(A.posts).forEach(paintPost); } };
})();
