/* Power activity sharing, public reshare of deleted posts (Necromancers), and the DMG lock for non-Necromancers. */
(function () {
  const A = window.NeedApp; if (!A || !A.dmgPower) return;
  const KEY = 'need.sharedDead';
  const isNecro = () => A.dmgPower.get() === 'Necromancer';
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
  const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };

  /* ---- DMG lock ---- */
  function lockSheet() {
    A.openSheet({ label: 'DMG locked', className: 'lock-sheet-wrap', build(panel, api) {
      const w = mk('div', 'lock-sheet');
      w.append(mk('div', 'ls-ico', '🔒'), mk('h3', '', 'DMG is for Necromancers'), mk('p', '', 'The Deleted Message Graveyard is the deep side of Hender. Only Necromancers can enter. Ask Hender for the power, or switch to it in test mode.'));
      const b = mk('button', 'btn btn-primary', 'See powers'); b.type = 'button'; b.addEventListener('click', () => { api.close(); setTimeout(() => A.openPowerSwitch && A.openPowerSwitch(), 250); });
      const c = mk('button', 'btn btn-outline', 'Not now'); c.type = 'button'; c.addEventListener('click', () => api.close());
      w.append(b, c); panel.append(w);
    } });
  }
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('.dmg-chip, .pw-peek');
    if (!t || isNecro()) return;
    e.stopPropagation(); e.preventDefault(); lockSheet();
  }, true);
  if (A.openDMG) { const o = A.openDMG; A.openDMG = function () { if (!isNecro()) return lockSheet(); return o.apply(this, arguments); }; }
  function syncChip() { document.querySelectorAll('.dmg-chip').forEach((c) => { c.classList.toggle('locked', !isNecro()); if (!isNecro()) { if (!c.dataset.lk) { c.dataset.lk = '1'; c.dataset.t = c.innerHTML; } if (!c.textContent.includes('🔒')) c.insertAdjacentText('beforeend', ' 🔒'); } else if (c.dataset.lk) { c.innerHTML = c.dataset.t; delete c.dataset.lk; } }); }
  document.addEventListener('power:changed', () => setTimeout(syncChip, 100)); setTimeout(syncChip, 1200);

  /* ---- share what a power just did ---- */
  let snack, snackT;
  function offer(text) {
    if (snack) snack.remove(); clearTimeout(snackT);
    snack = mk('div', 'share-snack'); snack.append(mk('span', '', 'Share what you just did?'));
    const y = mk('button', '', 'Share'); y.type = 'button'; y.addEventListener('click', () => { snack.remove(); A.addPost({ id: 'act-' + Date.now(), author: 'me', date: new Date(), text, baseLikes: 0 }, { position: 'start' }); A.toast('Shared to your feed'); });
    const x = mk('button', 'x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Dismiss'); x.addEventListener('click', () => snack.remove());
    snack.append(y, x); document.body.append(snack); snackT = setTimeout(() => snack && snack.remove(), 7000);
  }
  function postOf(el) { const pe = el.closest('.Post'); return pe && Object.values(A.posts).find((p) => p.el === pe); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('.act-like, .act-dislike'); if (!b) return;
    const p = postOf(b); if (!p || p.mine) return; const pw = A.dmgPower.get(); const who = (A.people[p.author] || {}).name || 'someone';
    setTimeout(() => {
      if (b.classList.contains('act-like') && pw === 'Incrementor' && (b.classList.contains('liked') || b.classList.contains('on') || b.getAttribute('aria-pressed') === 'true')) offer('⚡ Incrementor move: I amplified ' + who + '’s post. Your likes count extra when you hold this power.');
      if (b.classList.contains('act-dislike') && pw === 'Decrementor') offer('🧛 Decrementor move: I siphoned a like from ' + who + '’s post.');
    }, 500);
  }, true);
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.ng-btn, .ng-ic') && isNecro() && e.target.closest('.ng-btn') && !e.target.closest('.pub') && e.target.closest('.ng-btn').textContent.includes('artifact')) offer('🗝 Necromancer move: I saved a deleted post to my artifacts.'); }, true);

  /* ---- Necromancers reshare deleted content publicly; every power sees it ---- */
  function decorate(p) {
    if (!p.el || p.el.classList.contains('shared-dead')) return; p.el.classList.add('shared-dead');
    const top = p.el.querySelector('.post_top'); if (top && !top.querySelector('.sd-ribbon')) top.append(mk('span', 'sd-ribbon', '⚰ Deleted · shared by a Necromancer'));
  }
  function show(rec, position) {
    if (A.posts[rec.id]) return; const who = A.people[rec.author]; if (!who) return;
    A.addPost({ id: rec.id, author: rec.author, date: new Date(rec.date), text: rec.text, baseLikes: rec.likes || 7 }, { position });
    if (A.posts[rec.id]) decorate(A.posts[rec.id]);
  }
  window.NeedShare = { publishDeleted(s, who) {
    if (!isNecro()) return;
    const rec = { id: 'sd-' + Date.now(), author: Object.keys(A.people).find((k) => A.people[k] === who), date: new Date().toISOString(), text: s.text, likes: 0 };
    const all = load(); all.push(rec); save(all); show(rec, 'start'); A.toast('📢 Shared publicly. Every power can see it now.');
  } };
  const boot = () => load().forEach((r) => show(r, 'end'));
  document.addEventListener('app:loaded', () => setTimeout(boot, 600)); setTimeout(boot, 1500);
})();
