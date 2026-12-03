/*
 * Onboarding (Day 1) + Level 2 unlock (Day 3), from the Helectric Hender onboarding bible. Demo only.
 * Day 1: APE -> random power reveal -> welcome gifts -> first feed lessons -> done.
 * Day 3 (after 2 days, or the test jump in the menu): VV City, Medium, GTG, how fees work.
 * Money rules shown to users are the real ones: nothing about fees is hidden here.
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A || !A.pw || !A.pageState) return;
  const { h, store, toast } = A;
  const { st } = A.pw;
  const D = A.dmgInfo;
  const ob = Object.assign({ done: false, at: 0, look: '🔥', day3: false, city: 'VV Lagos', medium: '', moved: false, peeked: false, gaveGold: false, selfie: false }, store.get('onboard', null) || {});
  const save = () => store.set('onboard', ob);
  const feed = document.querySelector('.feed');
  const HENDER_FEE = 0.30;   // Hender's share of a sale. From the bible: confirm before launch. Shown openly below.
  const CITIES = [['VV Lagos', 5], ['VV Lekki', 2], ['VV Ikeja', 10], ['VV Ibadan', 4], ['VV Abuja', 6]];
  const cityTax = (n) => (CITIES.find((c) => c[0] === n) || CITIES[0])[1];
  const hender = A.people['a-helectric'];
  A.onboardPending = () => !ob.done;

  const sheet = (label, cls, body, then) => A.openSheet({ label, className: 'ob-sheet ' + (cls || ''), build(panel, api) {
    const go = () => { api.close(); if (then) setTimeout(then, 140); };
    panel.append(h('div', { class: 'sheet-body ob-body' }, ...body(go, api)));
  } });
  const big = (ico, title, sub) => [h('div', { class: 'ob-ico', 'aria-hidden': 'true', text: ico }), h('h2', { class: 'ob-title', text: title }), sub ? h('p', { class: 'ob-sub', text: sub }) : null];
  const cta = (label, fn) => h('button', { type: 'button', class: 'btn btn-primary ob-cta', onclick: fn }, label);
  const alt = (label, fn) => h('button', { type: 'button', class: 'btn btn-outline ob-cta', onclick: fn }, label);
  const li = (t) => h('li', { text: t });

  /* ================= DAY 1 ================= */
  function stepAPE() {
    const looks = ['😎', '🔥', '👑', '🌸'];
    const input = h('input', { type: 'text', class: 'ob-input', maxlength: '20', value: '@ape_' + Math.random().toString(36).slice(2, 6), 'aria-label': 'APE name' });
    const row = h('div', { class: 'ob-looks' });
    const paint = () => row.replaceChildren(...looks.map((l) => h('button', { type: 'button', class: 'ob-look' + (l === ob.look ? ' on' : ''), onclick: () => { ob.look = l; paint(); } }, l)));
    paint();
    sheet('Create your APE', '', (go) => [...big('🧬', 'Create your APE in 10 seconds', 'Your APE is you inside Hender. You can change your look later in settings.'),
      h('label', { class: 'ob-label', text: 'Pick your APE name' }), input, h('label', { class: 'ob-label', text: 'Pick your look' }), row,
      cta('Enter Hender →', () => {
        const handle = (input.value || '').replace(/^@/, '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20) || 'ape_user';
        A.people.me.handle = handle; A.people.me.name = '@' + handle + ' ' + ob.look; A.applyMeChange(); save(); go();
      }), h('p', { class: 'ob-fine', text: 'No power picker here. Hender picks your power next.' })], stepPower);
  }
  function stepPower() {
    A.revealPower();
    const t = setInterval(() => { if (!document.querySelector('.dmg-power-sheet')) { clearInterval(t); setTimeout(stepGift, 200); } }, 300);
  }
  function stepGift() {
    sheet('Welcome gift', '', (go) => [...big('🎉', 'Welcome to Hender, ' + A.people.me.name + '!', 'Two free gifts to try your power.'),
      h('ul', { class: 'ob-list' }, li('👍 1 FREE Goldlike to send'), li('👁️ 1 FREE Necro Peek')),
      h('p', { class: 'ob-sub', text: 'No need to pay. Just try am.' }),
      cta('Claim my gifts', () => { if (!st.offer) { st.offer = true; st.gold += 1; A.pw.commit(); } toast('👍 1 Goldlike added. 👁️ 1 Necro Peek ready.'); go(); })], () => { buildLessons(); toast('Try the three posts at the top of your feed'); feed.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  /* first feed lessons, pinned under the tabs */
  const lessons = h('div', { class: 'ob-lessons' });
  function card(...kids) { return h('div', { class: 'ob-card' }, h('div', { class: 'ob-card-top' }, h('img', { src: hender.avatar, alt: '' }), h('b', { text: '@hender_official' }), h('span', { class: 'pw-verified', text: '✔' })), ...kids); }
  function buildLessons() {
    if (ob.done) { lessons.remove(); return; }
    const c1 = h('div', {});
    const paint1 = () => c1.replaceChildren(card(ob.peeked
      ? h('p', { class: 'ob-quote', text: 'Deleted post: “I broke up with my boyfriend today because he no buy me Goldlike. 😭”' })
      : h('p', { text: 'This post was deleted by owner… 👀' }),
      ob.peeked ? h('p', { class: 'ob-fine', text: 'E work! That is Necromancer.' }) : h('button', { type: 'button', class: 'ob-btn', onclick: () => { ob.peeked = true; save(); paint1(); paintAll(); } }, '👁️ Use your FREE Necro Peek')));
    const c2 = h('div', {});
    const paint2 = () => c2.replaceChildren(card(h('p', { text: 'This is how Like and Goldlike work:' }),
      h('ul', { class: 'ob-list' }, li('⚡ Like: free. Just love, no money.'), li('👍 Goldlike: $1. The sender buys it, then sends it. The receiver earns $1.')),
      ob.gaveGold ? h('p', { class: 'ob-fine', text: 'Sent! Sender buys, receiver earns.' }) : h('button', { type: 'button', class: 'ob-btn', onclick: () => {
        if (st.gold < 1) return A.pw.openWallet();
        st.gold -= 1; st.sentTotal += 1; ob.gaveGold = true; save(); A.pw.commit(); paint2(); paintAll();
        A.pushNotification && A.pushNotification({ type: 'comment', who: 'a-helectric', text: 'replied: “Thank you, ' + A.people.me.name + '!”' });
        toast('Goldlike sent. Hender earns $1.00');
      } }, '👍 Send Goldlike')));
    const c3 = h('div', {});
    const paint3 = () => c3.replaceChildren(card(h('p', { text: 'Post your first selfie. People fit Goldlike you!' }),
      ob.selfie ? h('p', { class: 'ob-fine', text: 'Posted. Watch your notifications.' }) : h('button', { type: 'button', class: 'ob-btn', onclick: () => { const b = document.querySelector('.composer-photo') || document.querySelector('.composer-open'); b && b.click(); } }, '📸 Post now')));
    function paintAll() { paint1(); paint2(); paint3(); if (ob.peeked && ob.gaveGold && ob.selfie && !ob.done) setTimeout(stepDone, 1500); }
    lessons.replaceChildren(c1, c2, c3);
    paintAll();
    const anchor = feed.querySelector('.pw-strap') || feed.querySelector('.feed-top');
    if (anchor) anchor.after(lessons);
    buildLessons.repaint = paintAll;
  }
  document.addEventListener('post:added', (e) => {
    const p = A.posts[e.detail && e.detail.id];
    if (!p || !p.mine || ob.selfie || ob.done || !lessons.isConnected) return;
    ob.selfie = true; save(); buildLessons.repaint && buildLessons.repaint();
    setTimeout(() => {
      A.pageState.pg.earned = (A.pageState.pg.earned || 0) + 1; A.pageState.save();
      A.pushNotification && A.pushNotification({ type: 'like', who: 'a-helectric', text: 'Goldliked your post! You earned $1.00 (welcome bonus from NeedForSoftwares). Balance: $' + A.pageState.pg.earned.toFixed(2) });
      toast('👍 Hender Goldliked your post. You earned $1.00');
    }, 10000);
  });
  function stepDone() {
    if (ob.done) return;
    sheet('You are in', '', (go) => [...big('✅', 'You are now in Hender', ''),
      h('ul', { class: 'ob-list' }, li('APE: ' + A.people.me.name), li('Power: ' + A.pw.current() + ' ' + A.pw.info().icon + ' (given by Hender)'), li('Balance: $' + (A.pageState.pg.earned || 0).toFixed(2) + ' earned · ' + st.gold + ' Goldlike')),
      h('p', { class: 'ob-sub', text: 'Come back in 2 days to unlock VV City, Medium and GTG.' }), cta('Start vibing', go)],
      () => { lessons.remove(); });
    ob.done = true; ob.at = Date.now(); save();
  }

  /* ================= DAY 3 ================= */
  function screenCity(next) {
    const list = h('div', { class: 'ob-cities' });
    const paint = () => list.replaceChildren(...CITIES.map(([n, t]) => h('button', { type: 'button', class: 'ob-city' + (n === ob.city ? ' on' : ''), onclick: () => { ob.city = n; save(); paint(); } }, h('b', { text: n }), h('span', { text: t + '% city tax' }), n === ob.city ? h('small', { text: 'You are here' }) : null)));
    paint();
    sheet('VV Cities', '', (go) => [...big('🏙️', 'Welcome to VV Cities', 'Hender is made of cities. Each has its own owner, its own city tax and its own vibe. You can travel to any city, but you pay that city’s tax there.'), list, cta(next ? 'Continue' : 'Done', go)], next);
  }
  function screenMedium(next) {
    const rows = [['🛵', 'Danfo', 'Free', 'Slow, but e go reach.', true], ['🚗', 'Korope', '10 Goldlikes', 'Faster', false], ['✈️', 'Private jet', '500 Goldlikes', 'Fastest', false]];
    const list = h('div', { class: 'ob-cities' });
    const paint = () => list.replaceChildren(...rows.map(([i, n, pr, d, free]) => h('div', { class: 'ob-city' + (ob.medium === n ? ' on' : '') }, h('b', { text: i + ' ' + n }), h('span', { text: pr + ' · ' + d }),
      free ? h('button', { type: 'button', class: 'ob-btn', disabled: ob.medium === n, onclick: () => { ob.medium = n; save(); paint(); toast(i + ' ' + n + ' claimed'); } }, ob.medium === n ? 'Claimed' : 'Claim free ' + n) : h('small', { text: 'Buy later' }))));
    paint();
    sheet('Medium', '', (go) => [...big('🚗', 'You need a Medium to move', 'Your Medium is your car, bike or jet inside Hender. Use it to travel between VV Cities.'), list, cta('Continue', go)], next);
  }
  function gridSheet(tryMove, next) {
    const N = 6; const cells = []; const grid = h('div', { class: 'ob-grid' });
    const seed = (i) => (i * 7 + 3) % 5 < 2;
    for (let i = 0; i < N * N; i++) { const c = h('button', { type: 'button', class: 'ob-sq ' + (seed(i) ? 'g' : 'r'), 'aria-label': 'Grid square ' + (i + 1) }); cells.push(c); grid.append(c); }
    let used = ob.moved;
    cells.forEach((c) => c.addEventListener('click', () => { if (!tryMove) return toast('Watching the Grid. Squares flip when a city wins.'); if (used) return toast('Your free move is used.'); if (c.classList.contains('r')) { c.classList.replace('r', 'g'); used = true; ob.moved = true; save(); toast('⚔️ You took a square for ' + ob.city); } else toast('Pick a red square to take it.'); }));
    sheet('GTG', '', (go) => [...big('⚔️', 'The Grid', 'Red squares are being fought over. Green squares belong to a city that won them.'), grid, h('p', { class: 'ob-fine', text: tryMove ? 'Tap a red square to use your 1 free move.' : 'You can just watch and support your city.' }), cta(next ? 'Continue' : 'Close', go)], next);
  }
  function screenGTG(next) {
    sheet('GTG', '', (go, api) => [...big('⚔️', 'What is GTG?', 'GTG is one of the Grid Battles. The Grid is the map of all VV Cities. APEs fight for control of Grid squares. If your side wins a square, your city earns power and you earn Goldlikes. If you lose, you lose that square. It is a map battle, not a movie fight.'),
      cta('View Grid Battle', () => { api.close(); setTimeout(() => gridSheet(false, () => screenGTG(next)), 140); }), alt('Try 1 free GTG move', () => { api.close(); setTimeout(() => gridSheet(true, () => screenGTG(next)), 140); }),
      next ? alt('Continue', go) : null], next);
  }
  function screenTax(next) {
    const t = cityTax(ob.city) / 100, price = 10, city = price * t, hend = price * HENDER_FEE, keep = price - city - hend;
    sheet('How fees work', '', (go) => [...big('🧾', 'How Hender makes money', 'When you sell something in a VV City, part of the sale goes to two places. Both are shown here, nothing hidden.'),
      h('ul', { class: 'ob-list' }, li('City owner: ' + (t * 100) + '% (' + ob.city + ')'), li('Hender: ' + (HENDER_FEE * 100) + '%')),
      h('div', { class: 'pg-rows ob-calc' }, h('li', {}, h('span', { text: 'You sell for' }), h('b', { text: '$' + price.toFixed(2) })), h('li', {}, h('span', { text: 'City owner' }), h('b', { text: '−$' + city.toFixed(2) })), h('li', {}, h('span', { text: 'Hender' }), h('b', { text: '−$' + hend.toFixed(2) })), h('li', {}, h('span', { text: 'You keep' }), h('b', { text: '$' + keep.toFixed(2) }))),
      cta('I understand', go)], next || null);
  }
  function screenComplete() { ob.day3 = true; save(); sheet('Unlocked', '', (go) => [...big('✅', 'You unlocked full Hender', ''),
    h('ul', { class: 'ob-list' }, li('APE: ' + A.people.me.name), li('Power: ' + A.pw.current() + ' ' + A.pw.info().icon), li('City: ' + ob.city), li('Medium: ' + (ob.medium || 'none yet')), li('GTG: watch or fight for Grid squares')),
    h('p', { class: 'ob-sub', text: 'Find VV City, Medium and GTG any time in the menu.' }), cta('Continue vibing', go)]); }
  // chain: level -> city -> medium -> gtg -> tax -> complete
  const _city = screenCity, _med = screenMedium;
  function startDay3() {
    sheet('Level 2', '', (go) => [...big('🎉', 'Level 2 unlocked!', 'You have done well for 2 days. Now you unlock the real Hender:'), h('ul', { class: 'ob-list' }, li('🏙️ VV City'), li('🚗 Medium'), li('⚔️ GTG')), cta('Show me', go)],
      () => _city(() => _med(() => screenGTG(() => screenTax(screenComplete)))));
  }

  /* ================= menu + triggers ================= */
  const locked = (fn) => () => { if (!ob.day3) return toast('🔒 Unlocks on Day 3. Use “Test: jump to Day 3” in the menu to preview.'); fn(); };
  A.menuExtras.push(
    { label: '🏙️ VV City', fn: locked(() => _city(null)) },
    { label: '🛵 Medium', fn: locked(() => _med(null)) },
    { label: '⚔️ GTG Grid', fn: locked(() => gridSheet(true, null)) },
    { label: '⏩ Test: jump to Day 3', fn: () => { if (!ob.done) { ob.done = true; ob.at = Date.now(); } save(); startDay3(); } },
    { label: '🔁 Test: replay onboarding', fn: () => { store.set('onboard', null); const d = store.get('dmg', null) || {}; d.power = null; store.set('dmg', d); const p = store.get('powers', null) || {}; p.gold = 0; p.offer = false; store.set('powers', p); location.reload(); } });
  A.startDay3 = startDay3;
  A.onboard = { ob, save, sheet, big, cta, alt, li, CITIES };

  function kick() {
    if (document.querySelector('.auth-screen') || !store.get('session', null)) return;
    if (ob.done) {
      if (!ob.day3 && ob.at && Date.now() - ob.at > 2 * 864e5) setTimeout(startDay3, 800);
      return;
    }
    const d = store.get('dmg', null) || {};
    if (d.power && !ob.at && !store.get('onboardSeen', false) && !ob.apeShown) { /* existing tester with a power: skip Day 1 */ ob.done = true; ob.at = Date.now(); save(); return; }
    if (ob.apeShown) { buildLessons(); return; }
    ob.apeShown = true; save();
    setTimeout(stepAPE, 500);
  }
  document.addEventListener('session:start', () => setTimeout(kick, 400));
  document.addEventListener('app:loaded', () => setTimeout(kick, 400));
  if (document.documentElement.classList.contains('loaded')) setTimeout(kick, 400);
})();
