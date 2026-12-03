/* Instagram-style post layout: header, edge-to-edge media, action row, likes line, caption, comments link, time. */
(() => {
  'use strict';
  const A = window.NeedApp; if (!A) return;
  const feed = document.querySelector('.feed'); if (!feed) return;
  const ago = (d) => { const s = Math.max(1, (Date.now() - new Date(d).getTime()) / 1000); const m = s / 60, h = m / 60, dd = h / 24;
    if (m < 60) return Math.max(1, Math.round(m)) + (Math.round(m) === 1 ? ' MINUTE' : ' MINUTES') + ' AGO';
    if (h < 24) return Math.round(h) + (Math.round(h) === 1 ? ' HOUR' : ' HOURS') + ' AGO';
    if (dd < 7) return Math.round(dd) + (Math.round(dd) === 1 ? ' DAY' : ' DAYS') + ' AGO';
    return new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }).toUpperCase(); };
  function decorate(p) {
    const el = p && p.el; if (!el || el.querySelector('.ig-meta') || !el.querySelector('.icon')) return;
    const who = A.people[p.author]; const txt = el.querySelector('.post_text');
    if (txt && who) txt.dataset.by = who.name;
    const meta = document.createElement('div'); meta.className = 'ig-meta';
    const likes = document.createElement('div'); likes.className = 'ig-likes';
    const com = document.createElement('button'); com.type = 'button'; com.className = 'ig-comments';
    const time = document.createElement('div'); time.className = 'ig-time'; time.textContent = ago(p.date);
    meta.append(likes, com, time);
    el.querySelector('.icon').after(meta);
    const fmt = (n) => Number(n).toLocaleString('en-US');
    const paint = () => { const n = A.likeCount(p); likes.textContent = fmt(n) + (n === 1 ? ' like' : ' likes'); const c = p.comments.filter((x) => !A.isBlocked(x.who)).length; com.hidden = !c; com.textContent = c === 1 ? 'View 1 comment' : 'View all ' + fmt(c) + ' comments'; time.textContent = ago(p.date); };
    com.addEventListener('click', () => { const b = el.querySelector('.act-comment'); b && b.click(); });
    paint();
    const cnt = el.querySelectorAll('.act .count'); const mo = new MutationObserver(paint);
    cnt.forEach((n) => mo.observe(n, { childList: true, characterData: true, subtree: true }));
    p._igPaint = paint;
    /* double tap on media likes, like Instagram */
    const pic = el.querySelector('.Post_pic, .gallery');
    if (pic) { let last = 0; pic.addEventListener('click', () => { const t = Date.now(); if (t - last < 320) { const l = el.querySelector('.act-like'); if (l && !l.classList.contains('liked')) l.click(); const heart = document.createElement('span'); heart.className = 'ig-burst'; heart.textContent = '⚡'; pic.append(heart); setTimeout(() => heart.remove(), 700); } last = t; }); pic.style.position = 'relative'; }
  }
  const all = () => Object.values(A.posts).forEach(decorate);
  all(); document.addEventListener('post:added', all);
  let raf = 0; new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; all(); }); }).observe(feed, { childList: true, subtree: true });
  setInterval(() => Object.values(A.posts).forEach((p) => p._igPaint && p._igPaint()), 60000);
})();
