/* Rails extras: (1) rails rest after a few idle seconds; tapping the hh logo brings them back.
   (2) rail circles in People mode show a status ring when that person has a status. */
(function () {
  const A = window.NeedApp, O = window.Offrolling; if (!A || !O) return;
  const root = document.documentElement, topRail = document.getElementById('topRail'), rightRail = document.getElementById('rightRail');
  if (!topRail || !rightRail) return;
  const IDLE = 6000; let timer, asleep = false, held = false, told = false;
  const arm = () => { clearTimeout(timer); if (!asleep) timer = setTimeout(sleep, IDLE); };
  function sleep() {
    if (held || document.querySelector('#status-viewer, .sheet')) { arm(); return; }
    asleep = true; root.classList.add('rails-fade');
    setTimeout(() => { if (asleep) root.classList.add('rails-asleep'); }, 320);
    document.dispatchEvent(new CustomEvent('rails:sleep'));
    if (!told) { told = true; A.toast('Rails are resting. Tap the hh logo to bring them back.'); }
  }
  function wake() {
    asleep = false; root.classList.remove('rails-asleep'); void root.offsetWidth; root.classList.remove('rails-fade');
    arm(); document.dispatchEvent(new CustomEvent('rails:wake'));
  }
  A.railsAsleep = () => asleep; A.wakeRails = wake; A.railsPoke = arm;
  [topRail, rightRail].forEach((r) => {
    r.addEventListener('pointerdown', () => { held = true; arm(); }, true);
    ['pointerup', 'pointercancel'].forEach((e) => r.addEventListener(e, () => { held = false; arm(); }, true));
    r.addEventListener('wheel', arm, { passive: true }); r.addEventListener('keydown', arm);
  });
  document.addEventListener('tile:select', arm);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) arm(); });

  /* status rings on rail circles */
  const seenAll = (id) => { const l = (A.statuses[id] || []).length; return ((A.store.get('statusSeen', {}) || {})[id] || 0) >= l; };
  function rings() {
    for (let i = 0; i < O.total; i++) {
      const t = O.tile(i), id = 't' + i, has = !!(A.statuses && A.statuses[id] && A.statuses[id].length);
      t.classList.toggle('st-ring', has); t.classList.toggle('st-seen', has && seenAll(id));
    }
  }
  const mo = new MutationObserver(() => { if (!document.getElementById('status-viewer')) rings(); });
  mo.observe(document.body, { childList: true });
  document.addEventListener('tile:select', () => setTimeout(rings, 400));
  setTimeout(() => { rings(); arm(); }, 400);
})();
