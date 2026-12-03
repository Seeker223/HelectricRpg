/* Reshare: repost a post to your own feed, with or without a thought. Original is shown as a quote card. */
(() => {
  'use strict';
  const A = window.NeedApp; if (!A) return;
  const { h, store, toast } = A;
  const reshares = store.get('reshares', {});     // newPostId -> { orig, name, handle, text, image }
  const counts = store.get('reshareCount', {});   // origId -> n
  const save = () => { store.set('reshares', reshares); store.set('reshareCount', counts); };
  const SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>';

  function quote(info) {
    return h('div', { class: 'rs-quote' }, h('b', { text: info.name }), h('span', { text: ' @' + info.handle }),
      info.text ? h('p', { text: info.text.length > 160 ? info.text.slice(0, 157) + '…' : info.text }) : null,
      info.image ? h('img', { src: info.image, alt: '', loading: 'lazy' }) : null);
  }
  function decorate(p) {
    const info = reshares[p.id]; const el = p.el; if (!info || !el || el.querySelector('.rs-tag')) return;
    const top = el.querySelector('.post_top'); if (!top) return;
    top.before(h('div', { class: 'rs-tag', text: '🔁 You reshared' }));
    const head = el.querySelector('.post_head'); if (head) head.after(quote(info));
  }
  function doReshare(p, thought) {
    const who = A.people[p.author];
    const id = 'rs' + Date.now().toString(36);
    const np = A.addPost({ id, author: 'me', date: new Date(), text: thought || '', image: null, baseLikes: 0 }, { position: 'start' });
    reshares[id] = { orig: p.id, name: who.name, handle: who.handle, text: p.text || p.title || '', image: p.image || null };
    counts[p.id] = (counts[p.id] || 0) + 1; save();
    decorate(np); paintCount(p);
    toast('Reshared to your feed');
  }
  function openSheet(p) {
    A.openSheet({ label: 'Reshare', className: 'rs-sheet', build(panel, api) {
      const input = h('textarea', { class: 'rs-input', rows: '2', placeholder: 'Add a thought (optional)', maxlength: '280' });
      panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Reshare' })),
        h('div', { class: 'sheet-body' }, quote({ name: A.people[p.author].name, handle: A.people[p.author].handle, text: p.text || p.title, image: p.image }), input,
          h('button', { type: 'button', class: 'btn btn-primary rs-go', onclick: () => { api.close(); doReshare(p, input.value.trim()); } }, 'Reshare to my feed')));
    } });
  }
  function paintCount(p) {
    const n = counts[p.id] || 0; const l = p.el.querySelector('.ig-likes'); if (!l) return;
    let s = p.el.querySelector('.rs-count'); if (!n) { s && s.remove(); return; }
    if (!s) { s = h('span', { class: 'rs-count' }); l.after(s); }
    s.textContent = ' · ' + n + (n === 1 ? ' reshare' : ' reshares');
  }
  function wire(p) {
    const el = p.el; if (!el || el.querySelector('.act-reshare')) return;
    const c = el.querySelector('.act-comment'); if (!c) return;
    const b = h('button', { type: 'button', class: 'act act-reshare', 'aria-label': 'Reshare' }); b.innerHTML = SVG;
    b.addEventListener('click', () => openSheet(p));
    c.after(b); decorate(p); paintCount(p);
  }
  const all = () => Object.values(A.posts).forEach(wire);
  all(); document.addEventListener('post:added', () => setTimeout(all, 0));
  const feed = document.querySelector('.feed'); let raf = 0;
  if (feed) new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; all(); }); }).observe(feed, { childList: true, subtree: true });
})();
