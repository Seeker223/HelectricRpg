/* Splash screen, skeleton placeholders and lazy image loading. */
(() => {
  'use strict';
  const root = document.documentElement;
  const t0 = performance.now();
  const feed = document.querySelector('.feed');

  /* ---- skeleton cards for the feed ---- */
  function skeleton() {
    const mk = (img) => {
      const el = document.createElement('div'); el.className = 'sk-post';
      el.innerHTML = '<div class="sk-row"><div class="sk-c"></div><div style="flex:1"><div class="sk-l" style="width:46%"></div><div class="sk-l" style="width:30%;height:9px"></div></div></div>' +
        '<div class="sk-l" style="width:92%"></div><div class="sk-l" style="width:78%"></div>' + (img ? '<div class="sk-img"></div>' : '') +
        '<div class="sk-acts"><div class="sk-a"></div><div class="sk-a"></div><div class="sk-a"></div></div>';
      return el;
    };
    const wrap = document.createElement('div'); wrap.className = 'sk-wrap'; wrap.setAttribute('aria-hidden', 'true');
    wrap.append(mk(true), mk(false), mk(true)); return wrap;
  }
  let sk = null;
  if (feed) { sk = skeleton(); const first = feed.querySelector('.Post'); first ? first.before(sk) : feed.append(sk); }
  function showFeed() {
    if (feed) feed.classList.remove('feed-loading');
    if (sk) { sk.remove(); sk = null; }
    root.classList.add('loaded');
    document.dispatchEvent(new CustomEvent('app:loaded'));
  }

  /* ---- splash ---- */
  const splash = document.getElementById('splash');
  const MIN_SPLASH = 1100, MIN_SKELETON = 650;
  const after = (ms, fn) => setTimeout(fn, Math.max(0, ms - (performance.now() - t0)));
  function ready() {
    after(MIN_SPLASH, () => {
      if (splash) { splash.classList.add('splash-out'); setTimeout(() => splash.remove(), 500); }
      after(MIN_SPLASH + MIN_SKELETON, showFeed);
    });
  }
  if (document.readyState === 'complete') ready(); else window.addEventListener('load', ready, { once: true });
  setTimeout(() => { if (splash && splash.isConnected) splash.classList.add('splash-out'); if (feed && feed.classList.contains('feed-loading')) showFeed(); }, 5000); // safety net

  /* ---- lazy images (posts, avatars, gallery) ---- */
  const SEL = '.feed .Post img, .feed .rec-card img';
  function lazify(scope) {
    (scope || document).querySelectorAll(SEL).forEach((img) => {
      if (img.dataset.lz) return; img.dataset.lz = '1';
      const firstPost = img.closest('.Post') === feed.querySelector('.Post');
      if (!firstPost) { img.loading = 'lazy'; img.decoding = 'async'; }
      if (img.complete && img.naturalWidth) return;
      img.classList.add('lz');
      const done = () => img.classList.add('img-loaded');
      img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true });
    });
  }
  if (feed) {
    lazify(document);
    new MutationObserver((muts) => { if (muts.some((m) => m.addedNodes.length)) lazify(document); }).observe(feed, { childList: true, subtree: true });
  }
})();
