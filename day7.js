/*
 * Day 7 (Level 3): Electric Hender fuel + Marketplace, plus Necromancer extras. Demo only.
 * Rules kept from the bible: Marketplace fee is 10%, shown openly. Jobs only touch public or opt-in content.
 * Deliberately NOT built: "keep my secret for pay" (that is extortion) and jobs to expose a private person's deleted posts.
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A || !A.onboard || !A.pageState) return;
  const { h, store, toast } = A;
  const { ob, sheet, big, cta, alt, li } = A.onboard;
  const pgs = A.pageState;
  const d7 = Object.assign({ unlocked: false, fuel: 0, tank: 0, trips: 0, jobs: {} }, store.get('day7', null) || {});
  const save = () => store.set('day7', d7);
  const FEE = 0.10, TRIP = 5;
  const balance = () => (pgs.pg.earned || 0);
  const pay = (usd) => { pgs.pg.earned = Math.round((balance() + usd) * 100) / 100; pgs.save(); };
  const hender = A.people['a-helectric'];

  function screenLevel3() {
    sheet('Level 3', '', (go) => [...big('🎉', 'Level 3 unlocked!', 'You unlock Electric Hender (fuel) and the Marketplace. You are no longer a new user. You are a Hender citizen.'),
      h('ul', { class: 'ob-list' }, li('⛽ Electric Hender'), li('🛒 Marketplace')), cta('Show me', go)], screenFuel);
  }
  function screenFuel(next) {
    sheet('Electric Hender', '', (go) => [...big('⛽', 'Electric Hender is fuel', 'Your Medium needs fuel to move. Your Danfo ran on free fuel for 6 days. Now it is empty.'),
      h('ul', { class: 'ob-list' }, li('Example: VV Lagos to VV Lekki = ' + TRIP + ' Electric Hender'), li('Get it by: buying with Goldlike or Naira, winning Grid squares, or selling in the Marketplace')),
      h('p', { class: 'ob-sub', text: 'Your balance: ' + d7.fuel + ' Electric Hender · Danfo tank: ' + (d7.tank ? 'Full' : 'Empty') }),
      cta(d7.fuel >= 20 || d7.claimed ? 'Continue' : 'Claim 20 Electric Hender free', () => { if (!d7.claimed) { d7.claimed = true; d7.fuel += 20; save(); toast('⛽ +20 Electric Hender (free gift)'); } go(); })],
      typeof next === 'function' ? next : screenTank);
  }
  function screenTank(next) {
    const tank = h('div', { class: 'd7-tank' }, h('div', { class: 'd7-fill' })); const say = h('p', { class: 'ob-sub', text: d7.tank ? 'Your Danfo is full.' : 'Empty tank.' });
    const fillTo = () => { tank.firstChild.style.height = d7.tank ? '100%' : '4%'; }; fillTo();
    const fuelBtn = h('button', { type: 'button', class: 'btn btn-primary ob-cta' }, d7.tank ? 'Fuelled' : 'Fuel Danfo · ' + TRIP + ' Electric Hender');
    const tripBtn = h('button', { type: 'button', class: 'btn btn-outline ob-cta' }, 'Try travel to VV Ikeja');
    fuelBtn.addEventListener('click', () => { if (d7.tank) return; if (d7.fuel < TRIP) return toast('Not enough Electric Hender'); d7.fuel -= TRIP; d7.tank = 1; save(); fillTo(); say.textContent = '🛵 Prrrp! I don full! Your Danfo can now travel 1 trip.'; fuelBtn.textContent = 'Fuelled'; });
    tripBtn.addEventListener('click', () => { if (!d7.tank) return toast('Fuel your Danfo first'); d7.tank = 0; d7.trips++; save(); fillTo(); say.textContent = '📍 You reached VV Ikeja. Fuel is like petrol for your car: when it finishes, buy or earn more.'; });
    sheet('Fuel your Danfo', '', (go) => [...big('🛵', 'Fuel your Danfo', ''), tank, say, fuelBtn, tripBtn, cta('Continue', go)], typeof next === 'function' ? next : screenMarketIntro);
  }
  function screenMarketIntro(next) {
    sheet('Marketplace', '', (go) => [...big('🛒', 'Marketplace: sell your power', 'People pay you to use your power on public or opted-in content.'),
      h('ol', { class: 'ob-list' }, li('Buyer posts a job'), li('You accept it'), li('Hender holds the money (escrow)'), li('You do the job'), li('Hender pays you. Hender fee: 10%')),
      h('div', { class: 'pg-rows ob-calc' }, h('li', {}, h('span', { text: 'Buyer pays' }), h('b', { text: '$10.00' })), h('li', {}, h('span', { text: 'Hender fee (10%)' }), h('b', { text: '−$1.00' })), h('li', {}, h('span', { text: 'You get' }), h('b', { text: '$9.00' }))),
      cta('Open Marketplace', go)], typeof next === 'function' ? next : () => openMarket(screenDone));
  }

  /* jobs */
  const JOBS = [
    { id: 'j-hender', from: '@hender_official', power: 'Necromancer', title: 'Reveal 1 deleted post from the opt-in archive', pay: 2, bonus: true },
    { id: 'j-gist', from: '@gistlover', power: 'Necromancer', title: 'Reveal 1 deleted post from a public page archive', pay: 3 },
    { id: 'j-boost', from: '@promo_ade', power: 'Incrementor', title: 'Boost my launch post ×100', pay: 10 },
    { id: 'j-move', from: '@shopwithtayo', power: 'Decrementor', title: 'Move 10 likes from my old post to my new one', pay: 4 }
  ];
  function openMarket(next) {
    const cur = A.pw.current();
    const list = h('div', { class: 'ob-cities' });
    const paint = () => list.replaceChildren(...JOBS.map((j) => {
      const done = d7.jobs[j.id]; const ok = j.power === cur;
      const net = j.bonus ? j.pay : Math.round(j.pay * (1 - FEE) * 100) / 100;
      return h('div', { class: 'ob-city' }, h('div', { class: 'd7-job' }, h('b', { text: j.title }), h('span', { text: j.from + ' · pays $' + j.pay.toFixed(2) + (j.bonus ? ' (Hender bonus)' : ' · you get $' + net.toFixed(2)) + ' · needs ' + j.power })),
        done ? h('small', { text: '✔ Done' }) : ok ? h('button', { type: 'button', class: 'ob-btn', onclick: () => doJob(j, net, paint) }, 'Accept') : h('small', { text: '🔒' }));
    }));
    paint();
    sheet('Marketplace', '', (go) => [...big('🛒', 'Jobs for ' + A.pw.info().icon + ' ' + cur, 'Balance: $' + balance().toFixed(2) + '. Jobs for other powers are locked.'), list, h('p', { class: 'ob-fine', text: 'Jobs never involve private people’s deleted posts, and nobody can be paid to hide something.' }), cta(typeof next === 'function' ? 'Continue' : 'Close', go)], typeof next === 'function' ? next : null);
  }
  function doJob(j, net, repaint) {
    d7.jobs[j.id] = new Date().toISOString(); save();
    setTimeout(() => {
      pay(net);
      A.pushNotification && A.pushNotification({ type: 'system', who: 'a-helectric', text: 'You earned $' + net.toFixed(2) + ' from Marketplace. Balance: $' + balance().toFixed(2) });
      toast('💰 You earned $' + net.toFixed(2) + '. Balance $' + balance().toFixed(2));
      repaint();
    }, 600);
  }
  function screenDone() {
    d7.unlocked = true; save();
    sheet('Day 7 complete', '', (go) => [...big('✅', 'Day 7 complete', ''), h('ul', { class: 'ob-list' }, li('APE: ' + A.people.me.name), li('Power: ' + A.pw.current() + ' ' + A.pw.info().icon), li('City: ' + ob.city), li('Medium: ' + (ob.medium || 'Danfo') + ' · fuel ' + d7.fuel + ' Electric Hender'), li('Balance: $' + balance().toFixed(2)), li('Marketplace: sell your power')), h('p', { class: 'ob-sub', text: 'Find Electric Hender and Marketplace in the menu.' }), cta('Continue vibing', go)]);
  }
  function startDay7() { screenLevel3(); }
  A.startDay7 = startDay7;

  /* Necromancer power levels (progress is demo-derived) */
  function necroLevels() {
    const peeks = Object.keys((A.dmgInfo.db.opened) || {}).length, jobs = Object.keys(d7.jobs).filter((k) => k.indexOf('j-') === 0).length;
    const lv = [['Level 1', 'See 1 deleted post per day', 'Given on signup'], ['Level 2', 'See deleted messages in chat', 'Use Necro 10 times'], ['Level 3', 'See edited history (all versions)', 'Do 20 Marketplace jobs'], ['Level 4', 'See deleted posts from 7 days ago', 'Win 1 GTG battle with Necro'], ['Level 5', 'See deleted posts from 30 days ago', '100 Necro jobs + Level 4']];
    A.openSheet({ label: 'Necromancer levels', className: 'ob-sheet', build(panel) {
      panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: '👁️ Necromancer levels' })), h('div', { class: 'sheet-body' }, h('p', { class: 'ob-sub', text: 'Peeks used: ' + peeks + ' · jobs done: ' + jobs }), h('div', { class: 'pg-rows' }, lv.map(([a, b, c]) => h('li', {}, h('span', { text: a + ' · ' + b }), h('small', { text: c })))),
        h('p', { class: 'ob-fine', text: 'Levels are shown as a roadmap. Only Level 1 works in this prototype. “Keep secrets for pay” is not part of the app.' })));
    } });
  }

  /* "edited, 1 version deleted" demo post for Necromancers */
  function editedDemo() {
    const p = Object.values(A.posts).find((x) => x.rand && !x.el.querySelector('.ob-edited')); if (!p) return;
    const box = h('div', { class: 'ob-edited' }, h('small', { text: 'Edited 2 times. 1 version deleted.' }),
      h('button', { type: 'button', class: 'ob-btn', onclick: () => A.openSheet({ label: 'Deleted version', className: 'ob-sheet', build(panel) {
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: '👁️ Edit history' })), h('div', { class: 'sheet-body' }, h('p', { class: 'ob-fine', text: 'Original version (deleted)' }), h('p', { class: 'ob-quote', text: 'Wahala dey o. I go tell una who owe me money.' }), h('p', { class: 'ob-fine', text: 'Current version' }), h('p', { text: p.text })));
      } }) }, '👁️ See deleted version'));
    const head = p.el.querySelector('.post_head'); if (head) head.append(box);
  }
  setTimeout(editedDemo, 1200);

  const locked = (fn) => () => { if (!d7.unlocked) return toast('🔒 Unlocks on Day 7. Use “Test: jump to Day 7” in the menu.'); fn(); };
  A.menuExtras.push(
    { label: '⛽ Electric Hender', fn: locked(() => screenFuel(null)) },
    { label: '🛒 Marketplace', fn: locked(() => openMarket(null)) },
    { label: '👁️ Necromancer levels', fn: necroLevels },
    { label: '⏩ Test: jump to Day 7', fn: startDay7 });
  document.addEventListener('session:start', () => { if (!d7.unlocked && ob.day3 && ob.at && Date.now() - ob.at > 6 * 864e5 && d7.trips >= 3) setTimeout(startDay7, 1500); });
})();
