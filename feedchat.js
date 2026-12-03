/* In-feed chat: when a new message arrives, a small chat box appears right after the post you last viewed.
   You can reply from the feed. It only appears for new incoming messages. */
(() => {
  'use strict';
  const A = window.NeedApp; if (!A || !A.addChatMessage) return;
  const { h } = A;
  const feed = document.querySelector('.feed'); if (!feed) return;
  let lastViewed = null; const seen = new Set(); const timers = new Map();
  const cards = {};   // personId -> card
  let pending = [];   // messages waiting for a viewed post

  const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((en) => {
    const el = en.target;
    if (en.isIntersecting) { timers.set(el, setTimeout(() => { lastViewed = el; if (!seen.has(el)) { seen.add(el); } flush(); }, 1200)); }
    else { clearTimeout(timers.get(el)); }
  }), { root: feed, threshold: 0.6 }) : null;
  const watch = () => { if (!io) return; feed.querySelectorAll('.Post').forEach((el) => { if (!el._fcw) { el._fcw = 1; io.observe(el); } }); };
  watch(); new MutationObserver(watch).observe(feed, { childList: true, subtree: true });

  const bubble = (m) => h('div', { class: 'fc-b ' + (m.from === 'me' ? 'me' : 'them'), text: m.text });
  function build(id) {
    const p = A.people[id];
    const thread = h('div', { class: 'fc-thread' });
    const input = h('input', { type: 'text', class: 'fc-input', placeholder: 'Reply to ' + p.name.split(' ')[0] + '…', 'aria-label': 'Reply' });
    const paint = () => { thread.replaceChildren(...A.chatMessages(id).slice(-4).map(bubble)); thread.scrollTop = thread.scrollHeight; };
    const send = () => {
      const t = input.value.trim(); if (!t) return; input.value = '';
      A.addChatMessage(id, 'me', t); A.markChatRead(id); paint();
      setTimeout(() => A.receiveMessage(id, id === 'a-ai' && A.aiAnswerText ? A.aiAnswerText(t) : A.replyText(id, t)), 1600 + Math.random() * 1400);
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
    const card = h('section', { class: 'fc', 'data-chat': id },
      h('div', { class: 'fc-head' }, h('button', { type: 'button', class: 'fc-who', onclick: () => A.openChat(id) }, A.avatar(p, 'fc-av'), h('span', {}, h('b', { text: p.name }), h('small', { text: 'New message' }))),
        h('button', { type: 'button', class: 'fc-x', 'aria-label': 'Dismiss', onclick: () => { card.remove(); delete cards[id]; } }, '✕')),
      thread, h('div', { class: 'fc-send' }, input, h('button', { type: 'button', class: 'fc-go', 'aria-label': 'Send', onclick: send }, '➤')));
    card.paint = paint; paint(); return card;
  }
  function show(id) {
    if (!lastViewed || !lastViewed.isConnected) { if (!pending.includes(id)) pending.push(id); return; }
    let card = cards[id];
    if (card && card.isConnected) { card.paint(); return; }
    card = cards[id] = build(id);
    /* skip past any chat card already sitting under this post */
    let anchor = lastViewed; while (anchor.nextElementSibling && anchor.nextElementSibling.classList.contains('fc')) anchor = anchor.nextElementSibling;
    anchor.after(card);
  }
  function flush() { const q = pending; pending = []; q.forEach(show); }
  document.addEventListener('chat:message', (e) => {
    const { personId, message } = e.detail || {};
    if (!personId || message.from === 'me') return;
    if (document.querySelector('.chat-sheet, [data-chat-open="' + personId + '"]')) return;
    show(personId);
  });
  /* demo: someone messages you from time to time while you scroll */
  const contacts = ['t2', 't5', 't3', 't7'].filter((id) => A.people[id]);
  const LINES = ['Did you see this post?', 'Free later today?', 'Abeg check your DM when you can', 'Haha this feed is something 😂', 'Are you coming tonight?', 'Send me that link you mentioned'];
  let i = 0;
  setInterval(() => { if (!lastViewed || !contacts.length || document.hidden) return; A.receiveMessage(contacts[i++ % contacts.length], LINES[i % LINES.length]); }, 45000);
  /* first one shortly after your first viewed post, so it is easy to find */
  let first = false; const kick = setInterval(() => { if (lastViewed && !first && contacts.length) { first = true; clearInterval(kick); setTimeout(() => A.receiveMessage(contacts[0], 'Hey! Did you see this post?'), 6000); } }, 1000);
})();
