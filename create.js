/* Helectric create button: replaces the "What's on your mind?" composer bar. */
(() => {
  'use strict';
  const A = window.NeedApp; if (!A || !A.openPostComposer) return;
  const nav = document.querySelector('.navicons'); if (!nav || nav.querySelector('.hh-create')) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'hh-create'; b.setAttribute('aria-label', 'Create');
  b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.2 2 5 13.4h5.6L9.6 22 19 9.8h-5.7z" fill="currentColor"/></svg>';
  b.addEventListener('click', () => A.openActionSheet('Create', [
    { label: '✍️  Write a post', fn: () => A.openPostComposer(false) },
    { label: '🖼️  Photo post', fn: () => A.openPostComposer(true) },
    { label: 'Cancel', fn: () => {} }]));
  const items = nav.querySelectorAll('[data-nav]'); nav.insertBefore(b, items[2] || null);
})();
