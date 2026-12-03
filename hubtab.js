/* Hender tab: the offer, power strap, DMG tip and lessons live in their own feed tab with a badge. */
(function () {
  const feed = document.querySelector('.feed'); if (!feed) return;
  const SEL = '.pw-offer,.pw-strap,.dmg-strap,.ob-lessons';
  let hub, tabBtn, badge, open = false;
  function build() {
    const tabs = feed.querySelector('.feed-tabs'); if (!tabs) return false;
    if (tabBtn) return true;
    badge = document.createElement('span'); badge.className = 'tab-badge'; badge.hidden = true;
    tabBtn = document.createElement('button'); tabBtn.type = 'button'; tabBtn.className = 'feed-tab hh-tab'; tabBtn.setAttribute('role', 'tab'); tabBtn.setAttribute('aria-selected', 'false');
    tabBtn.append('Hender ', badge); tabs.append(tabBtn);
    hub = document.createElement('section'); hub.className = 'hh-hub'; hub.hidden = true; hub.setAttribute('aria-label', 'Hender');
    const empty = document.createElement('p'); empty.className = 'hh-hub-empty'; empty.textContent = 'All caught up. New offers and lessons will land here.';
    hub.append(empty); feed.querySelector('.feed-top').after(hub);
    tabBtn.addEventListener('click', () => set(true));
    tabs.querySelectorAll('.feed-tab:not(.hh-tab)').forEach((t) => t.addEventListener('click', () => set(false)));
    return true;
  }
  function set(on) {
    open = on; feed.classList.toggle('hub-open', on); hub.hidden = !on;
    feed.querySelectorAll('.feed-tab').forEach((t) => { const a = on ? t === tabBtn : false; if (on || t === tabBtn) { t.classList.toggle('active', a); t.setAttribute('aria-selected', String(a)); } });
    if (on) feed.scrollTo({ top: 0 });
    sync();
  }
  function count() {
    let n = 0;
    if (hub.querySelector('.pw-offer-btn:not(.done)')) n++;
    n += hub.querySelectorAll('.ob-card .ob-btn').length;
    if (hub.querySelector('.dmg-strap')) n++;
    return n;
  }
  let busy = false;
  function sync() {
    if (!build() || busy) return; busy = true;
    document.querySelectorAll(SEL).forEach((el) => { if (el.parentNode !== hub) hub.append(el); });
    const n = count(); const t = String(n > 9 ? '9+' : n); if (badge.textContent !== t) badge.textContent = t; if (badge.hidden === !!n) badge.hidden = !n;
    { const e = hub.querySelector('.hh-hub-empty'), z = hub.querySelectorAll(SEL).length > 0; if (e.hidden !== z) e.hidden = z; }
    { const l = 'Hender' + (n ? ', ' + n + ' new' : ''); if (tabBtn.getAttribute('aria-label') !== l) tabBtn.setAttribute('aria-label', l); }
    busy = false;
  }
  let tm; const mo = new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(sync, 80); });
  function start() { sync(); if (hub) mo.observe(document.querySelector('.app, body'), { childList: true, subtree: true }); }
  ['app:loaded', 'session:start', 'power:changed'].forEach((e) => document.addEventListener(e, () => setTimeout(sync, 50)));
  document.addEventListener('DOMContentLoaded', () => setTimeout(start, 600));
  if (document.readyState !== 'loading') setTimeout(start, 600);
})();
