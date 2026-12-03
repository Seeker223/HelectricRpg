/* Hender pages: Goldlike, Grid Contract, Payment, Necromancer, Incrementor, Decrementor, DMG. Demo only. */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A || !A.pw || !A.dmgInfo) return;
  const { h, store, toast } = A;
  const { st } = A.pw;
  const D = A.dmgInfo;
  const NGN = 1500; // demo rate only
  const naira = (usd) => '₦' + Math.round(usd * NGN).toLocaleString('en-NG');
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const pg = Object.assign({ signed: {}, receipts: [], earned: 0 }, store.get('pages', null) || {});
  const savePg = () => store.set('pages', pg);
  A.pageState = { pg, save: savePg };

  /* ---------- building blocks ---------- */
  const stat = (n, label) => h('div', { class: 'pg-stat' }, h('b', { text: String(n) }), h('span', { text: label }));
  const hero = (icon, title, sub, cls) => h('div', { class: 'pg-hero ' + (cls || '') }, h('span', { class: 'pg-hero-ico', 'aria-hidden': 'true', text: icon }), h('h3', { text: title }), h('p', { text: sub }));
  const sect = (title, ...kids) => h('section', { class: 'pg-sect' }, h('h4', { text: title }), ...kids);
  const rule = (t) => h('li', { text: t });
  const btn = (label, fn, cls) => h('button', { type: 'button', class: 'pg-btn ' + (cls || ''), onclick: fn }, label);
  function page(label, className, bodyFn) {
    A.openSheet({ label, className: 'pg-sheet ' + (className || ''), build(panel, api) {
      const go = (name) => { api.close(); setTimeout(() => open(name), 60); };
      panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: label })), h('div', { class: 'sheet-body pg-body' }, bodyFn(go, api)));
    } });
  }
  const nav = (go, ...names) => h('div', { class: 'pg-nav' }, names.map((n) => btn(PAGES[n].icon + ' ' + PAGES[n].title, () => go(n), 'ghost')));

  /* ---------- Goldlike ---------- */
  function goldlikePage(go) {
    const received = Math.round(pg.earned * 100) / 100;
    return h('div', {},
      hero('👍', 'Goldlike', 'Buy one, send it, and the creator earns $1 the moment you tap.', 'gold'),
      h('div', { class: 'pg-stats' }, stat(st.gold, 'in wallet'), stat(st.sentTotal, 'sent'), stat('$' + received.toFixed(2), 'earned')),
      h('div', { class: 'pg-actions' }, btn('Buy Goldlikes', () => go('payment'), 'primary'), btn('Wallet', A.pw.openWallet)),
      st.offer ? null : sect('Gift waiting', h('p', { class: 'pg-note', text: 'Helectric Hender has 1 free Goldlike for you. Claim it from the card at the top of your feed.' })),
      sect('How it works', h('ol', { class: 'pg-list' }, rule('Buy Goldlikes in packs. Price per Goldlike is $1 (about ' + naira(1) + ' at the demo rate).'), rule('Tap the gold 👍 at the top of a post to send one.'), rule('The creator earns $1 per Goldlike. You cannot Goldlike your own post.'), rule('Goldlike is separate from the normal ⚡ like, which stays free.'))),
      sect('Sent by you', sentList()),
      nav(go, 'contract', 'payment'));
  }
  function sentList() {
    const rows = Object.entries(st.goldOn).filter(([, n]) => n > 0);
    if (!rows.length) return h('p', { class: 'pg-note', text: 'Nothing sent yet. Your Goldlikes will show up here.' });
    return h('ul', { class: 'pg-rows' }, rows.slice(0, 8).map(([id, n]) => { const p = A.posts[id]; const who = p && A.people[p.author]; return h('li', {}, h('span', { text: (who ? who.name : 'Creator') + ' · ' + (p ? A.postLabel(p).slice(0, 36) : id) }), h('b', { text: '👍 ×' + n })); }));
  }

  /* ---------- Payment (demo, no card entry) ---------- */
  function paymentPage(go) {
    let pack = 1, method = 'card'; const METHODS = [['card', '💳 Card', 'Paystack'], ['transfer', '🏦 Bank transfer', 'Flutterwave'], ['ussd', '📱 USSD', 'Paystack']];
    const total = h('b', { class: 'pg-total' });
    const packs = h('div', { class: 'pg-packs' }); const methods = h('div', { class: 'pg-methods' });
    const paint = () => {
      const [label, n, price] = A.pw.PACKS[pack];
      const usd = parseFloat(price.replace('$', ''));
      total.textContent = price + ' · ' + naira(usd);
      packs.replaceChildren(...A.pw.PACKS.map(([l, , pr], i) => h('button', { type: 'button', class: 'pg-pack' + (i === pack ? ' on' : ''), onclick: () => { pack = i; paint(); } }, h('b', { text: l }), h('span', { text: pr }))));
      methods.replaceChildren(...METHODS.map(([k, l, via]) => h('button', { type: 'button', class: 'pg-method' + (k === method ? ' on' : ''), onclick: () => { method = k; paint(); } }, h('span', { text: l }), h('small', { text: 'via ' + via }))));
    };
    const pay = btn('Pay (demo)', () => {
      const [label, n, price] = A.pw.PACKS[pack];
      pay.disabled = true; pay.textContent = 'Processing…';
      setTimeout(() => {
        st.gold += n; A.pw.commit();
        const ref = 'HH-' + Date.now().toString(36).toUpperCase();
        pg.receipts.unshift({ ref, label, price, method, at: new Date().toISOString() }); pg.receipts = pg.receipts.slice(0, 20); savePg();
        toast('Demo payment ok: +' + n + ' Goldlike' + (n > 1 ? 's' : '') + '. Ref ' + ref);
        go('payment');
      }, 1100);
    }, 'primary wide');
    paint();
    return h('div', {},
      hero('💳', 'Payment', 'Pick a pack and a method. This is a demo: no money moves and no card details are collected.'),
      sect('1. Pack', packs), sect('2. Method', methods),
      sect('3. Confirm', h('div', { class: 'pg-sum' }, h('span', { text: 'Total' }), total), pay),
      sect('Receipts', pg.receipts.length ? h('ul', { class: 'pg-rows' }, pg.receipts.slice(0, 6).map((r) => h('li', {}, h('span', { text: r.label + ' · ' + r.ref }), h('b', { text: r.price })))) : h('p', { class: 'pg-note', text: 'No payments yet.' })),
      sect('Payouts', h('p', { class: 'pg-note', text: 'Creators will withdraw earnings to a Nigerian bank account. Needs identity checks and a licensed payment partner before launch.' })),
      nav(go, 'goldlike', 'contract'));
  }

  /* ---------- Grid Contract ---------- */
  const CONTRACTS = [
    { id: 'creator', icon: '👍', title: 'Creator Contract', terms: ['You earn $1 for every Goldlike sent to your posts.', 'Payouts go to a verified bank account.', 'Hender may hold payouts for fraud checks.', 'Self-Goldlikes and farmed accounts are void.'] },
    { id: 'power', icon: '⚡', title: 'Power Contract', terms: ['Hender assigns your power. It can change.', 'Powers never touch money or real likes on other platforms.', 'Abuse of a power can pause it.', 'Powers have no cash value.'] },
    { id: 'dmg', icon: '💀', title: 'DMG Contract', terms: ['Deleted posts rest in the Graveyard for the holder to restore.', 'OD (Object Deletion) erases a post for good.', 'You can always erase your own data permanently.', 'Only opt-in archive posts appear in The Gate.'] },
    { id: 'ape', icon: '🧩', title: 'APE Contract', terms: ['Artifacts from deleted posts become Virtualverse items.', 'Rarity follows post depth, not popularity.', 'APE jobs and institutes are opt-in.', 'API keys stay private to the owner.'] },
    { id: 'gate', icon: '🗝️', title: 'Gate Contract', terms: ['Needs Necromancer power or 500 DMG points.', 'Peeks are read-only.', 'No screenshots of private content.', 'Reports can revoke access.'] },
    { id: 'pay', icon: '💳', title: 'Payment Contract', terms: ['All purchases are final unless a payment fails.', 'Prices are shown in USD with a Naira estimate.', 'Payments go through a licensed provider.', 'Receipts are kept in Payment.'] }
  ];
  function contractPage(go) {
    const grid = h('div', { class: 'pg-grid' });
    const paint = () => grid.replaceChildren(...CONTRACTS.map((c) => h('button', { type: 'button', class: 'pg-tile' + (pg.signed[c.id] ? ' signed' : ''), onclick: () => detail(c) },
      h('span', { class: 'pg-tile-ico', text: c.icon }), h('b', { text: c.title }), h('small', { text: pg.signed[c.id] ? '✔ Signed' : 'Tap to review' }))));
    function detail(c) {
      A.openSheet({ label: c.title, className: 'pg-sheet', build(panel, api) {
        const sign = btn(pg.signed[c.id] ? '✔ Signed (tap to revoke)' : 'Sign (demo)', () => { if (pg.signed[c.id]) delete pg.signed[c.id]; else pg.signed[c.id] = new Date().toISOString(); savePg(); paint(); api.close(); toast(pg.signed[c.id] ? c.title + ' signed (demo)' : 'Contract revoked'); }, 'primary wide');
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: c.icon + ' ' + c.title })), h('div', { class: 'sheet-body pg-body' }, h('ol', { class: 'pg-list' }, c.terms.map(rule)), h('p', { class: 'pg-note', text: 'Draft terms for the prototype. Have a Nigerian lawyer review before launch (NDPA, payments, creator tax).' }), sign));
      } });
    }
    paint();
    return h('div', {}, hero('📜', 'Grid Contract', 'Every deal inside Hender in one grid. Tap a tile to read it and sign.'), h('div', { class: 'pg-stats' }, stat(Object.keys(pg.signed).length + '/' + CONTRACTS.length, 'signed')), grid, nav(go, 'goldlike', 'payment'));
  }

  /* ---------- Power pages ---------- */
  function powerPage(name, icon, blurb, rules, statsFn, extra) {
    return (go) => {
      const on = A.pw.current() === name;
      return h('div', {},
        hero(icon, name, blurb, 'p-' + name.toLowerCase()),
        h('div', { class: 'pg-actions' }, btn(on ? '✔ Active power' : 'Use this power', () => { A.dmgPower.set(name); toast(icon + ' You are now a ' + name); go(name.toLowerCase()); }, on ? '' : 'primary')),
        h('div', { class: 'pg-stats' }, ...statsFn()),
        sect('Rules', h('ol', { class: 'pg-list' }, rules.map(rule))),
        extra ? extra(go) : null,
        nav(go, 'dmg', 'contract'));
    };
  }
  const incrementorPage = powerPage('Incrementor', '⚡', 'Tap 👍 again and again. Every tap adds one more like.',
    ['First tap likes the post, every tap after adds +1.', 'Boosts are saved on the post.', 'Only works while Incrementor is active.', 'Goldlike is not boosted. It always costs one Goldlike.'],
    () => [stat(sum(st.boost), 'boosts'), stat(Object.keys(st.boost).length, 'posts'), stat(Math.max(0, ...Object.values(st.boost)), 'best post')],
    () => { const pad = h('button', { type: 'button', class: 'pg-pad' }, '⚡ Tap to charge'); let n = 0; pad.addEventListener('click', () => { n++; pad.textContent = '⚡ ×' + n; pad.classList.remove('pop'); void pad.offsetWidth; pad.classList.add('pop'); }); return sect('Practice pad', pad, h('p', { class: 'pg-note', text: 'Just for feel. Real boosts happen on posts.' })); });
  const decrementorPage = powerPage('Decrementor', '🧛🏾', 'Steal a like from one post, then give it to another.',
    ['Tap the dislike bolt on a post to steal one like into your stash.', 'With a stash, tap 👍 on another post to give one.', 'You cannot steal from your own posts.', 'Victims see a trace.'],
    () => [stat(st.stash, 'stash'), stat(sum(st.stolen), 'stolen'), stat(Object.keys(st.stolen).length, 'victims')],
    () => { const rows = Object.entries(st.stolen).filter(([, n]) => n > 0); return sect('Steal log', rows.length ? h('ul', { class: 'pg-rows' }, rows.slice(0, 8).map(([id, n]) => { const p = A.posts[id]; const who = p && A.people[p.author]; return h('li', {}, h('span', { text: who ? who.name : 'Someone' }), h('b', { text: '−' + n })); })) : h('p', { class: 'pg-note', text: 'No steals yet.' })); });
  const necromancerPage = powerPage('Necromancer', '👁️', 'Open The Gate and see what other people deleted.',
    ['Posts with a 👁️ badge have deleted items.', 'You get free Peeks, then you need DMG points.', 'Peeks are read-only.', 'Only opt-in archive posts show.'],
    () => [stat(D.db.peeks, 'free peeks'), stat(D.db.points, 'DMG pts'), stat(D.db.items.length, 'in your graveyard')],
    () => sect('The Gate', h('div', { class: 'pg-actions' }, btn('Open The Gate', () => A.openDMG('gate'), 'primary'))));

  /* ---------- DMG ---------- */
  function dmgPage(go) {
    const r = D.rankOf(D.db.points), nx = D.nextRank(D.db.points);
    const counts = { common: 0, rare: 0, legendary: 0 }; D.db.items.forEach((i) => { counts[i.tier] = (counts[i.tier] || 0) + 1; });
    return h('div', {},
      hero('💀', 'DMG', 'Deleted Message Graveyard. Delete no mean gone.', 'p-dmg'),
      h('div', { class: 'pg-stats' }, stat(r.icon + ' ' + r.n, 'rank'), stat(D.db.points, 'points'), stat(D.db.items.length, 'buried')),
      nx ? h('p', { class: 'pg-note', text: nx.min - D.db.points + ' more points to ' + nx.icon + ' ' + nx.n + '.' }) : null,
      h('div', { class: 'pg-actions' }, btn('Open Graveyard', () => A.openDMG('mine'), 'primary'), btn('The Gate', () => A.openDMG('gate'))),
      sect('Two ways to delete', h('ul', { class: 'pg-list' }, rule('💀 DMG-delete: rests in the Graveyard, you can restore it.'), rule('🔥 OD (Object Deletion): gone for good.'))),
      sect('Ranks', h('ul', { class: 'pg-rows' }, D.RANKS.map((x) => h('li', {}, h('span', { text: x.icon + ' ' + x.n + ' · ' + x.note }), h('b', { text: x.min + '+' }))))),
      sect('Artifacts', h('ul', { class: 'pg-rows' }, Object.entries(D.TIERS).map(([k, t]) => h('li', {}, h('span', { text: t.icon + ' ' + t.unit + ' · ' + t.layer }), h('b', { text: '×' + counts[k] }))))),
      nav(go, 'necromancer', 'contract'));
  }

  /* ---------- registry + index ---------- */
  const PAGES = {
    goldlike: { icon: '👍', title: 'Goldlike', fn: goldlikePage },
    contract: { icon: '📜', title: 'Grid Contract', fn: contractPage },
    payment: { icon: '💳', title: 'Payment', fn: paymentPage },
    necromancer: { icon: '👁️', title: 'Necromancer', fn: necromancerPage },
    incrementor: { icon: '⚡', title: 'Incrementor', fn: incrementorPage },
    decrementor: { icon: '🧛🏾', title: 'Decrementor', fn: decrementorPage },
    dmg: { icon: '💀', title: 'DMG', fn: dmgPage },
    grid: { icon: '🔷', title: 'Grid', direct: () => A.openGrid && A.openGrid() },
    guilds: { icon: '🛡️', title: 'Guilds & APE Lab', direct: () => A.openGuilds && A.openGuilds() },
    virtualverse: { icon: '🌐', title: 'Virtualverse', direct: () => { const v = A.virtualverse; if (v && v.locations[0]) v.enter(v.locations[0].id); } }
  };
  function open(name) {
    const x = PAGES[name]; if (!x) return openIndex();
    if (x.direct) return x.direct();
    page(x.icon + ' ' + x.title, 'pg-' + name, x.fn);
  }
  function openIndex() {
    page('🧭 Hender pages', '', (go) => h('div', { class: 'pg-grid' }, Object.entries(PAGES).map(([k, x]) => h('button', { type: 'button', class: 'pg-tile', onclick: () => go(k) }, h('span', { class: 'pg-tile-ico', text: x.icon }), h('b', { text: x.title })))));
  }
  A.openPage = open;
  A.menuExtras.push({ label: '🧭 Hender pages', fn: openIndex });
  /* wire entry points */
  document.addEventListener('click', (e) => {
    const s = e.target.closest('.pw-strap-main'); if (s) open(A.pw.current().toLowerCase() === 'mortal' ? 'goldlike' : A.pw.current().toLowerCase());
    const g = e.target.closest('.pw-pack'); if (g && !g.closest('.pg-sheet')) { /* wallet packs stay quick demo top-ups */ }
  });
  document.addEventListener('click', (e) => { const g = e.target.closest('.pw-gold-chip'); if (g) { e.stopImmediatePropagation(); open('goldlike'); } }, true);
})();
