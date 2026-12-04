/*
 * Need AI — interactions
 *  - like toggle + like/comment counts
 *  - comments bottom sheet
 *  - profile bottom sheet (rail tiles, post authors, search results)
 *  - "See more" text expansion
 *  - full search screen (people, posts, comments, typo-tolerant, highlights, recents)
 * All user state (likes, follows, comments, recent searches) is saved in localStorage when available.
 */
(() => {
  'use strict';

  /* ---------- helpers ---------- */
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v === false || v == null) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      e.append(kid);
    }
    return e;
  }

  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem('need.' + key); return v ? JSON.parse(v) : fallback; }
      catch (_) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem('need.' + key, JSON.stringify(value)); } catch (_) { /* storage unavailable */ }
    }
  };

  store.setSafe = function (key, value) {
    try { localStorage.setItem('need.' + key, JSON.stringify(value)); return true; } catch (_) { return false; }
  };

  function fmt(n) {
    if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'K';
    return String(n);
  }
  const ago = (date) => (window.NeedTime ? window.NeedTime.label(date) : date.toLocaleString());

  let toastTimer;
  function toast(message) {
    let t = document.getElementById('toast');
    if (!t) { t = h('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(t); }
    t.textContent = message;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
  }

  /* ---------- data ---------- */
  const tileNodes = Array.from(document.querySelectorAll('.top .img-container, .right .img-container'))
    .sort((a, b) => Number(a.dataset.id) - Number(b.dataset.id));

  const tileProfiles = [
    ['Amaka Obi', 'Lagos, Nigeria', 'Product designer who sketches interfaces on napkins. Coffee first, pixels second.'],
    ['Tunde Bakare', 'Ibadan, Nigeria', 'Backend engineer. Loves clean APIs, jollof debates and long-distance running.'],
    ['Chidi Eze', 'Enugu, Nigeria', 'Community builder helping young developers land their first job.'],
    ['Zainab Musa', 'Kano, Nigeria', 'Data analyst turning messy spreadsheets into clear stories.'],
    ['Femi Adeyemi', 'Abeokuta, Nigeria', 'Mobile developer. Android by day, music producer by night.'],
    ['Ngozi Okafor', 'Abuja, Nigeria', 'Policy researcher interested in technology, transport and cities.'],
    ['Ibrahim Sani', 'Kaduna, Nigeria', 'Hardware tinkerer and solar energy enthusiast.'],
    ['Kemi Balogun', 'Lagos, Nigeria', 'Writer and editor. Finds the right word, usually on the third try.'],
    ['Emeka Nwosu', 'Port Harcourt, Nigeria', 'Fintech founder. Building payments that work even when the network does not.'],
    ['Halima Yusuf', 'Maiduguri, Nigeria', 'Teacher, tutor and tireless advocate for girls in STEM.'],
    ['Segun Ajayi', 'Lagos, Nigeria', 'Photographer capturing everyday life in the city.'],
    ['Bisi Lawal', 'Ilorin, Nigeria', 'Full-stack developer who documents everything she learns.'],
    ['Uche Okoro', 'Owerri, Nigeria', 'Game designer and storyteller. Currently prototyping a village trading game.'],
    ['Funke Alabi', 'Lagos, Nigeria', 'Marketing lead who believes good products speak for themselves.'],
    ['Musa Danjuma', 'Jos, Nigeria', 'Open-source contributor and weekend farmer.'],
    ['Ada Nnamdi', 'Awka, Nigeria', 'UX researcher. Asks "why" five times before lunch.'],
    ['Dayo Olawale', 'Ibadan, Nigeria', 'Cloud engineer keeping the lights on, quietly.'],
    ['Rita Okonkwo', 'Asaba, Nigeria', 'Customer success manager and community moderator.'],
    ['Sule Abdullahi', 'Sokoto, Nigeria', 'Electrical engineering student building a smart meter.'],
    ['Tola Fashola', 'Lagos, Nigeria', 'Entrepreneur. Three startups, one very patient family.']
  ];
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  const people = {};
  tileProfiles.forEach(([name, location, bio], i) => {
    const node = tileNodes[i];
    const img = node && node.querySelector('img');
    people['t' + i] = {
      id: 't' + i, name, bio, location,
      handle: name.toLowerCase().replace(/[^a-z]+/g, '_'),
      avatar: img ? img.getAttribute('src') : 'assets/NEED_symbol.png',
      joined: months[(i * 5) % 12] + ' ' + (2024 + (i % 3)),
      followers: 180 + ((i * 7919) % 4200),
      following: 40 + ((i * 131) % 600)
    };
  });
  [
    ['a-need', 'NEED For Softwares', 'needforsoftwares', 'Building software that meets real needs. Product updates, community stories and tech talk from the NEED team.', 'Lagos, Nigeria', 'March 2025', 12400, 58],
    ['a-ai', 'Need AI', 'needai', 'Your helpful AI companion inside the NEED community. Smarter search, faster answers.', 'Everywhere', 'June 2025', 8900, 12],
    ['a-helectric', 'Helectric Hender', 'helectric_hender', 'Makers, learners and curious minds sharing their work in the open.', 'Abuja, Nigeria', 'January 2025', 5300, 87]
  ].forEach(([id, name, handle, bio, location, joined, followers, following]) => {
    people[id] = { id, name, handle, bio, location, joined, followers, following, avatar: 'assets/NEED_symbol.png', author: true };
  });
  people.me = { id: 'me', name: 'You', handle: 'you', bio: 'Member of the NEED community.', location: '', avatar: 'assets/NEED_symbol.png', followers: 0, following: 0 };
  Object.assign(people.me, store.get('profile', {}));
  {
    let joined = store.get('joined', null);
    if (!joined) { joined = new Date().toISOString(); store.set('joined', joined); }
    const jd = new Date(joined);
    people.me.joined = months[jd.getMonth()] + ' ' + jd.getFullYear();
  }
  const myFollowers = store.get('myFollowers', []); // ids of people who followed me (simulated)

  const NOW = Date.now();
  const mins = (m) => new Date(NOW - m * 60000).toISOString();
  const seedComments = {
    p1: [['t3', 'Jobs and welfare first. Everything else follows from there.', 35], ['t8', 'Fuel price is hitting every small business I know.', 90], ['t5', 'Good question. We need data, not slogans.', 160], ['t0', 'Reform that people can actually feel in their pockets.', 300]],
    p2: [['t1', 'The new feed is so much faster. Great work!', 120], ['t11', 'Loving the profile sheets, very smooth.', 400]],
    p3: [['t4', 'Joined last week and already learning a lot.', 1500], ['t12', 'Working on a village trading game, happy to share!', 2000], ['t7', 'Hello from Lagos!', 2600]],
    p4: [['t17', 'Thank you for keeping the community kind.', 4300]],
    p5: [['t6', 'Count me in for early access!', 9000], ['t9', 'Search that forgives typos? Yes please.', 9500], ['t2', 'Would love to try it.', 10000]],
    p6: [['t14', 'Proud to be part of it.', 20000], ['t10', 'Best community online, honestly.', 21000]]
  };

  const posts = {};
  document.querySelectorAll('.Post[data-id]').forEach((el, i) => {
    const id = el.dataset.id;
    const time = el.querySelector('.post_time');
    const pic = el.querySelector('.Post_pic img');
    posts[id] = {
      id, el,
      author: el.dataset.author,
      date: new Date(time ? time.getAttribute('datetime') : NOW),
      title: (el.querySelector('.post_head h1') || {}).textContent || '',
      text: (el.querySelector('.post_text') || {}).textContent || '',
      image: pic && el.querySelector('.Post_pic.photo') ? pic.getAttribute('src') : null,
      baseLikes: 40 + ((i * 317) % 900),
      extraLikes: 0,
      comments: (seedComments[id] || []).map(([who, text, m], n) => ({ id: id + '-s' + n, who, text, date: mins(m) }))
    };
  });

  /* persisted state */
  const liked = store.get('liked', {});
  const follows = store.get('follows', {});
  const myComments = store.get('comments', {});

  const blocked = store.get('blocked', {});
  const hidden = store.get('hidden', {});
  const saved = store.get('saved', {});
  const commentLikes = store.get('commentLikes', {});
  const isBlocked = (id) => !!blocked[id];

  const likeCount = (p) => p.baseLikes + (p.extraLikes || 0) + (liked[p.id] ? 1 : 0);
  const followerCount = (person) => (person.id === 'me' ? myFollowers.length : person.followers + (follows[person.id] ? 1 : 0));
  const followingCount = (person) => (person.id === 'me' ? Object.keys(follows).length : person.following);

  /* ---------- bottom sheets ---------- */
  let zIndex = 3000;
  const sheetStack = [];

  function openSheet({ label, className, build }) {
    const previouslyFocused = document.activeElement;
    const backdrop = h('div', { class: 'sheet-backdrop' });
    const panel = h('div', { class: 'sheet ' + (className || ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': label, tabindex: '-1' });
    const grab = h('button', { type: 'button', class: 'sheet-grab', 'aria-label': 'Expand panel', 'aria-expanded': 'false' }, h('span'));
    const closeBtn = h('button', { type: 'button', class: 'sheet-close', 'aria-label': 'Close' }, '×');
    panel.append(grab, closeBtn);
    backdrop.append(panel);
    backdrop.style.zIndex = String(++zIndex);
    document.body.append(backdrop);

    let closed = false;
    const api = {
      panel,
      close() {
        if (closed) return;
        closed = true;
        const i = sheetStack.indexOf(api);
        if (i !== -1) sheetStack.splice(i, 1);
        backdrop.classList.remove('open');
        const remove = () => backdrop.remove();
        panel.addEventListener('transitionend', remove, { once: true });
        setTimeout(remove, 400);
        if (previouslyFocused && previouslyFocused.focus && document.contains(previouslyFocused)) {
          try { previouslyFocused.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
        }
      }
    };
    sheetStack.push(api);
    closeBtn.addEventListener('click', api.close);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) api.close(); });

    /* drag the handle / header: up = expand to full screen, down = collapse, then close */
    let expanded = false;
    let defaultH = 0;
    const fullH = () => (window.visualViewport ? window.visualViewport.height : window.innerHeight);
    const setExpanded = (on, animate = true) => {
      if (on === expanded) return;
      if (!defaultH) defaultH = panel.offsetHeight;
      panel.style.transition = animate ? '' : 'none';
      panel.style.maxHeight = 'none';
      if (on) {
        panel.style.height = panel.offsetHeight + 'px';
        void panel.offsetHeight;
        panel.classList.add('expanded');
        panel.style.height = fullH() + 'px';
      } else {
        panel.classList.remove('expanded');
        panel.style.height = defaultH + 'px';
        const clear = () => { if (!expanded) { panel.style.height = ''; panel.style.maxHeight = ''; } };
        panel.addEventListener('transitionend', clear, { once: true });
        setTimeout(clear, 350);
      }
      expanded = on;
      grab.setAttribute('aria-label', on ? 'Collapse panel' : 'Expand panel');
      grab.setAttribute('aria-expanded', String(on));
    };
    window.addEventListener('resize', () => { if (expanded && !closed) panel.style.height = fullH() + 'px'; });

    let drag = null;
    let suppressClick = false;
    const dragStart = (e) => {
      if (e.target.closest('.sheet-close')) return;
      if (!defaultH && !expanded) defaultH = panel.offsetHeight;
      drag = { y: e.clientY, h0: panel.offsetHeight, dy: 0, t: performance.now() };
      panel.style.transition = 'none';
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
    };
    const dragMove = (e) => {
      if (!drag) return;
      drag.dy = e.clientY - drag.y;
      if (Math.abs(drag.dy) > 4) suppressClick = true;
      if (!expanded && drag.dy < 0) {           // growing upwards
        panel.style.maxHeight = 'none';
        panel.style.transform = '';
        panel.style.height = Math.min(fullH(), drag.h0 - drag.dy) + 'px';
      } else if (!expanded) {                   // pulling down to dismiss
        panel.style.transform = `translateY(${drag.dy}px)`;
      } else if (drag.dy > 0) {                 // shrinking from full screen
        panel.style.height = Math.max(defaultH, drag.h0 - drag.dy) + 'px';
      }
    };
    const dragEnd = (e) => {
      if (!drag) return;
      const { dy, h0, t } = drag; drag = null;
      panel.style.transition = ''; panel.style.transform = '';
      if (e.type === 'pointercancel') { if (expanded) panel.style.height = fullH() + 'px'; else if (panel.style.height) { panel.style.height = ''; panel.style.maxHeight = ''; } return; }
      const fast = Math.abs(dy) / Math.max(1, performance.now() - t) > 0.6; // px per ms
      if (!expanded) {
        if (dy < -(fast ? 20 : 60)) { panel.style.height = h0 + 'px'; setExpanded(true); }
        else if (dy > (fast ? 40 : 100)) api.close();
        else { panel.style.height = ''; panel.style.maxHeight = ''; }
      } else if (dy > (fast ? 20 : 70)) setExpanded(false);
      else panel.style.height = fullH() + 'px';
    };
    build(panel, api);
    const grabBtn = panel.querySelector('.sheet-grab');
    grabBtn.addEventListener('click', () => {
      if (suppressClick) { suppressClick = false; return; }
      if (!defaultH && !expanded) defaultH = panel.offsetHeight;
      setExpanded(!expanded);
    });
    panel.querySelectorAll('.sheet-grab, .sheet-head').forEach((el) => {
      el.addEventListener('pointerdown', dragStart);
      el.addEventListener('pointermove', dragMove);
      el.addEventListener('pointerup', dragEnd);
      el.addEventListener('pointercancel', dragEnd);
    });
    api.expand = () => setExpanded(true);
    api.isExpanded = () => expanded;

    requestAnimationFrame(() => requestAnimationFrame(() => {
      backdrop.classList.add('open');
      const target = panel.querySelector('[data-autofocus]') || panel;
      try { target.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
    }));
    return api;
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sheetStack.length) {
      e.preventDefault();
      sheetStack[sheetStack.length - 1].close();
    }
  });

  /* ---------- avatars ---------- */
  function avatar(person, cls) {
    return h('img', { class: 'avatar ' + (cls || ''), src: person.avatar, alt: '', draggable: 'false' });
  }

  /* ---------- status / reels viewer (WhatsApp-style) ---------- */
  const statusImgs = ['IMG_20261031_193955_252.jpg', 'IMG_20261031_193955_660.jpg', 'IMG_20261031_193955_640.jpg', 'IMG_20261031_193954_928.jpg', 'IMG_20261031_194004_079.jpg', 'Screenshot_20261112_101214_Quibbles.jpg', 'Screenshot_20261112_101900_Quibbles.jpg', 'need_logo.jpg'];
  const statusCaptions = ['Out and about today', 'Work in progress…', 'Community vibes', 'Throwback to last week', 'New day, new ideas'];
  const statusTexts = [
    ['Good morning, NEED family! ☀️', 'linear-gradient(135deg,#9b1b3f,#ff8a00)'],
    ['Build things people actually need.', 'linear-gradient(135deg,#0f2027,#2c5364)'],
    ['Small steps every day add up.', 'linear-gradient(135deg,#7b2ff7,#f107a3)'],
    ['Weekend mode: ON 😎', 'linear-gradient(135deg,#11998e,#38ef7d)']
  ];
  const statusOrder = Object.keys(people).filter((id) => id !== 'me');
  const statuses = {};
  statusOrder.forEach((id, i) => {
    const n = 2 + (i % 3);
    statuses[id] = Array.from({ length: n }, (_, j) => {
      const date = mins((i * 53 + j * 97) % 1300 + 5);
      if ((i + j) % 3 === 2) {
        const [text, bg] = statusTexts[(i + j) % statusTexts.length];
        return { type: 'text', text, bg, date };
      }
      return { type: 'image', src: 'assets/' + statusImgs[(i * 2 + j) % statusImgs.length], caption: statusCaptions[(i + j) % statusCaptions.length], date };
    }).sort((a, b) => new Date(a.date) - new Date(b.date)); // oldest first, like WhatsApp
  });
  // some people have no active status, so their rail circle opens their profile instead
  statusOrder.slice().forEach((id, i) => { if (i % 4 === 3) { delete statuses[id]; statusOrder.splice(statusOrder.indexOf(id), 1); } });
  const statusSeen = store.get('statusSeen', {}); // personId -> how many items were viewed
  const statusLikes = store.get('statusLikes', {});
  // my own statuses: stored on this device, expire after 24 hours like WhatsApp
  const MY_TTL = 24 * 3600 * 1000;
  statuses.me = store.get('myStatus', []).filter((x) => Date.now() - new Date(x.date).getTime() < MY_TTL);
  function saveMine() {
    try { localStorage.setItem('need.myStatus', JSON.stringify(statuses.me)); return true; } catch (_) { return false; }
  }
  const hasStatus = (id) => !!(statuses[id] && statuses[id].length);
  const allSeen = (id) => id !== 'me' && hasStatus(id) && (statusSeen[id] || 0) >= statuses[id].length;

  function openStatus(startId, startIndex) {
    if (!hasStatus(startId) || document.getElementById('status-viewer')) return;
    const previouslyFocused = document.activeElement;
    const DURATION = 5000;
    const isMine = startId === 'me';
    const order = isMine ? ['me'] : statusOrder; // my own status plays on its own
    let pi = order.indexOf(startId);
    let si = Math.min(statusSeen[startId] || 0, statuses[startId].length - 1);
    if (allSeen(startId) || isMine) si = 0;
    if (startIndex != null) si = Math.min(startIndex, statuses[startId].length - 1);
    let raf = 0; let startT = 0; let elapsed = 0; let ready = false; let closed = false;
    const pauses = new Set();

    const barsEl = h('div', { class: 'sv-bars' });
    const avatarEl = h('img', { class: 'avatar sv-avatar', alt: '' });
    const nameEl = h('span', { class: 'sv-name' });
    const timeEl = h('span', { class: 'sv-time' });
    const closeBtn = h('button', { type: 'button', class: 'sv-close', 'aria-label': 'Close status' }, '×');
    const head = h('div', { class: 'sv-head' }, avatarEl, h('div', { class: 'sv-who' }, nameEl, timeEl), closeBtn);
    [avatarEl, head.querySelector('.sv-who')].forEach((el) => { el.style.cursor = 'pointer'; el.addEventListener('click', () => { if (isMine) return; const id = order[pi]; close(); setTimeout(() => openProfile(id), 60); }); });
    const media = h('div', { class: 'sv-media' });
    const caption = h('p', { class: 'sv-caption' });
    const stage = h('div', { class: 'sv-stage' }, media, caption);
    const hint = h('div', { class: 'sv-pause', 'aria-hidden': 'true' }, '❚❚');
    const replyInput = h('input', { type: 'text', class: 'sv-reply', maxlength: '300', 'aria-label': 'Reply to status', enterkeyhint: 'send' });
    const likeBtn = h('button', { type: 'button', class: 'sv-like', 'aria-label': 'Like status', 'aria-pressed': 'false' }, '♡');
    const delBtn = h('button', { type: 'button', class: 'sv-delete' }, 'Delete status');
    const form = h('form', { class: 'sv-foot', autocomplete: 'off' }, isMine ? delBtn : [replyInput]);
    /* Reels-style layout: action rail on the right, creator + caption + audio at the bottom-left */
    const mk = (cls, icon, label) => { const c = h('span', { class: 'sv-count' }); const b = h('button', { type: 'button', class: 'sv-act ' + cls, 'aria-label': label }, h('span', { class: 'sv-ico', text: icon }), c); return { b, c }; };
    const rLike = mk('sv-act-like', '♡', 'Like'), rComment = mk('sv-act-comment', '✉', 'Comment'), rReshare = mk('sv-act-reshare', '⟳', 'Reshare'),
      rShare = mk('sv-act-share', '➤', 'Share'), rDl = mk('sv-act-dl', '⬇', 'Download'), rSave = mk('sv-act-save', '⚑', 'Save'), rGold = mk('sv-act-gold', '👍', 'Send Goldlike'), rMore = mk('sv-act-more', '⋯', 'More');
    likeBtn.hidden = true;
    /* Download with a Helectric Hender watermark and the creator's username */
    const downloadReel = async () => {
      try {
        const id = order[pi], it = list()[si], who = person(), W = 1080, H = 1920;
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
        if (it.type === 'image') {
          const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = it.src; });
          const k = Math.max(W / im.width, H / im.height); const w = im.width * k, hh = im.height * k; g.drawImage(im, (W - w) / 2, (H - hh) / 2, w, hh);
        } else {
          const cs = (it.bg.match(/#[0-9a-f]{3,8}/gi) || ['#222', '#555']); const gr = g.createLinearGradient(0, 0, W, H); cs.forEach((c, n) => gr.addColorStop(n / Math.max(1, cs.length - 1), c)); g.fillStyle = gr; g.fillRect(0, 0, W, H);
          g.fillStyle = '#fff'; g.font = '700 86px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          const words = it.text.split(' '); const lines = []; let ln = ''; words.forEach((wd) => { const t = ln ? ln + ' ' + wd : wd; if (g.measureText(t).width > W - 200 && ln) { lines.push(ln); ln = wd; } else ln = t; }); lines.push(ln);
          lines.forEach((l, n) => g.fillText(l, W / 2, H / 2 + (n - (lines.length - 1) / 2) * 110));
        }
        const bar = g.createLinearGradient(0, H - 420, 0, H); bar.addColorStop(0, 'rgba(0,0,0,0)'); bar.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = bar; g.fillRect(0, H - 420, W, 420);
        const logo = await new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = 'assets/helectric_hh_logo_only.png'; });
        g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 12;
        g.fillStyle = '#fff'; g.font = '700 54px system-ui, sans-serif'; g.fillText('@' + who.handle, W - 70, H - 120);
        g.font = '600 38px system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillText('Helectric Hender', W - 70, H - 70);
        if (logo) { const lw = 190, lh = lw * logo.height / logo.width; g.drawImage(logo, W - 70 - lw, H - 120 - 70 - lh, lw, lh); }
        const blob = await new Promise((res) => cv.toBlob(res, 'image/png'));
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'helectric-hender-' + who.handle + '-' + new Date().toISOString().slice(0, 10) + '.png';
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Saved with the Helectric Hender watermark');
      } catch (_) { toast('Could not download this one'); }
    };
    const audioBtn = h('button', { type: 'button', class: 'sv-sound', 'aria-label': 'Sound' }, '🔊');
    const rail = h('div', { class: 'sv-rail' }, ...(isMine ? [rDl.b, rMore.b] : [rLike.b, rComment.b, rReshare.b, rGold.b, rShare.b, rDl.b, rSave.b, rMore.b]));
    const infoAv = h('img', { class: 'avatar sv-info-av', alt: '' }); const infoName = h('b', { class: 'sv-info-name' });
    const followBtn = h('button', { type: 'button', class: 'sv-follow' }, 'Follow');
    const infoCap = h('p', { class: 'sv-info-cap' });
    const audio = h('div', { class: 'sv-audio' }, h('span', { text: '♫' }), h('span', { class: 'sv-audio-t' }));
    const info = h('div', { class: 'sv-info' }, h('div', { class: 'sv-info-top' }, infoAv, infoName, isMine ? null : followBtn), infoCap, audio);
    const root = h('div', { id: 'status-viewer', class: 'status-viewer reels', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Status viewer' }, stage, hint, barsEl, head, audioBtn, rail, info, form);
    // inline essentials so the viewer still covers the screen even if an older stylesheet is cached
    Object.assign(root.style, { position: 'fixed', top: '0', right: '0', bottom: '0', left: '0', background: '#000', color: '#fff', display: 'flex', flexDirection: 'column', zIndex: '6000' });
    document.body.append(root);

    const person = () => people[order[pi]];
    const list = () => statuses[order[pi]];
    const isLiked = () => !!statusLikes[order[pi] + ':' + si];

    function setBar(fraction) {
      const fill = barsEl.children[si] && barsEl.children[si].firstChild;
      if (fill) fill.style.transform = 'scaleX(' + Math.min(1, Math.max(0, fraction)) + ')';
    }
    function frame(t) {
      if (closed || pauses.size || !ready) return;
      elapsed = t - startT;
      setBar(elapsed / DURATION);
      if (elapsed >= DURATION) { next(); return; }
      raf = requestAnimationFrame(frame);
    }
    function play() {
      cancelAnimationFrame(raf);
      if (closed || pauses.size || !ready) return;
      startT = performance.now() - elapsed;
      raf = requestAnimationFrame(frame);
    }
    function setPause(reason, on) {
      if (on) pauses.add(reason); else pauses.delete(reason);
      root.classList.toggle('paused', pauses.size > 0);
      if (pauses.size) cancelAnimationFrame(raf); else play();
    }

    function show(direction) {
      const p = person(); const items = list(); const item = items[si];
      cancelAnimationFrame(raf); elapsed = 0; ready = false;
      barsEl.replaceChildren(...items.map((_, i) => {
        const fill = h('i');
        fill.style.transform = 'scaleX(' + (i < si ? 1 : 0) + ')';
        return h('span', { class: 'sv-bar' }, fill);
      }));
      avatarEl.src = p.avatar; nameEl.textContent = p.name; timeEl.textContent = ago(new Date(item.date));
      caption.textContent = ''; caption.hidden = true;
      infoAv.src = p.avatar; infoName.textContent = p.name;
      infoCap.textContent = item.type === 'image' ? item.caption : item.text; infoCap.hidden = !infoCap.textContent;
      audio.querySelector('.sv-audio-t').textContent = (si % 2 ? 'Trending sound · ' : 'Original audio · ') + p.name;
      { const fol = window.NeedApp.follows || {}; const on = !!fol[order[pi]]; followBtn.textContent = on ? 'Following' : 'Follow'; followBtn.classList.toggle('on', on); }
      { const k = order[pi] + ':' + si; let hsh = 0; for (const ch of k) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
        const lk = 40 + (hsh % 900) + (isLiked() ? 1 : 0); rLike.c.textContent = lk >= 1000 ? (lk / 1000).toFixed(1) + 'K' : lk; rLike.b.classList.toggle('on', isLiked()); rLike.b.firstChild.textContent = isLiked() ? '♥' : '♡';
        rComment.c.textContent = 3 + (hsh % 60); rReshare.c.textContent = 1 + (hsh % 25); rShare.c.textContent = 'Share'; rDl.c.textContent = 'Save file'; rGold.c.textContent = 'Gold';
        const saved = !!store.get('statusSaved', {})[k]; rSave.b.classList.toggle('on', saved); rSave.c.textContent = saved ? 'Saved' : 'Save'; }
      replyInput.placeholder = 'Reply to ' + p.name + '…';
      likeBtn.textContent = isLiked() ? '♥' : '♡';
      likeBtn.classList.toggle('on', isLiked());
      likeBtn.setAttribute('aria-pressed', String(isLiked()));
      const content = item.type === 'text'
        ? h('div', { class: 'sv-text', style: 'background:' + item.bg }, h('p', { text: item.text }))
        : h('img', { class: 'sv-img', src: item.src, alt: item.caption, draggable: 'false' });
      media.className = 'sv-media' + (direction ? ' slide-' + direction : '');
      media.replaceChildren(content);
      if (item.type === 'text') { ready = true; play(); }
      else {
        const go = () => { ready = true; play(); };
        if (content.complete && content.naturalWidth) go();
        else { content.addEventListener('load', go, { once: true }); content.addEventListener('error', go, { once: true }); }
      }
      // remember progress
      const id = order[pi];
      if (id !== 'me' && (statusSeen[id] || 0) < si + 1) { statusSeen[id] = si + 1; store.set('statusSeen', statusSeen); document.dispatchEvent(new CustomEvent('status:seen', { detail: { id } })); }
      // preload the next image
      const nxt = items[si + 1] || (statuses[order[pi + 1]] || [])[0];
      if (nxt && nxt.type === 'image') new Image().src = nxt.src;
    }

    function changePerson(dir) {
      const np = pi + dir;
      if (np < 0) { elapsed = 0; show(); return; }
      if (np >= order.length) { close(); return; }
      pi = np;
      const id = order[pi];
      si = dir > 0 && !allSeen(id) ? Math.min(statusSeen[id] || 0, statuses[id].length - 1) : 0;
      show(dir > 0 ? 'left' : 'right');
    }
    function next() { if (si < list().length - 1) { si++; show(); } else changePerson(1); }
    function prev() { if (si > 0) { si--; show(); } else changePerson(-1); }

    function close() {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('visibilitychange', onVisibility);
      root.classList.add('closing');
      setTimeout(() => root.remove(), 220);
      if (previouslyFocused && previouslyFocused.focus && document.contains(previouslyFocused)) {
        try { previouslyFocused.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
      }
    }

    /* gestures: tap = next/prev, hold = pause, swipe down = close, swipe sideways = other person */
    let g = null;
    stage.addEventListener('pointerdown', (e) => {
      g = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, dy: 0 };
      try { stage.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
      setPause('hold', true);
    });
    stage.addEventListener('pointermove', (e) => {
      if (!g) return;
      g.dx = e.clientX - g.x; g.dy = e.clientY - g.y;
      if (Math.abs(g.dy) > Math.abs(g.dx) && g.dy > 0 && false) {
        stage.style.transform = 'translateY(' + g.dy + 'px) scale(' + Math.max(0.85, 1 - g.dy / 1500) + ')';
        root.style.background = 'rgba(0,0,0,' + Math.max(0.2, 1 - g.dy / 500) + ')';
      }
    });
    const endGesture = (e) => {
      if (!g) return;
      const { dx, dy, t } = g; g = null;
      stage.style.transform = ''; root.style.background = '';
      setPause('hold', false);
      if (e.type === 'pointercancel') return;
      const quick = performance.now() - t < 250;
      if (dy > 110 && Math.abs(dy) > Math.abs(dx)) { if (pi > 0 && !isMine) changePerson(-1); else close(); return; }
      if (dy < -90 && Math.abs(dy) > Math.abs(dx)) { changePerson(1); return; }
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)) { changePerson(dx < 0 ? 1 : -1); return; }
      if (quick && Math.abs(dx) < 12 && Math.abs(dy) < 12) {
        const rect = stage.getBoundingClientRect();
        if (e.clientX - rect.left < rect.width * 0.3) prev(); else next();
      }
    };
    stage.addEventListener('pointerup', endGesture);
    stage.addEventListener('pointercancel', endGesture);
    stage.addEventListener('contextmenu', (e) => e.preventDefault());

    closeBtn.addEventListener('click', close);
    delBtn.addEventListener('click', () => {
      list().splice(si, 1);
      saveMine();
      document.dispatchEvent(new CustomEvent('status:mine'));
      if (!list().length) { close(); return; }
      si = Math.min(si, list().length - 1);
      show();
    });
    const rest = (b, fn) => { b.b.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); b.b.addEventListener('pointerdown', (e) => e.stopPropagation()); };
    rest(rLike, () => likeBtn.click());
    rest(rComment, () => replyInput.focus());
    rest(rReshare, () => { const it = list()[si]; statuses.me.push(Object.assign({}, it, { date: new Date().toISOString(), from: order[pi] })); saveMine(); document.dispatchEvent(new CustomEvent('status:mine')); toast('Reshared to your status'); });
    rest(rGold, () => { toast('Open the post to send a Goldlike'); });
    rest(rDl, downloadReel);
    rest(rShare, () => { const t = 'Check out ' + person().name + '’s status on Helectric Hender'; if (navigator.share) navigator.share({ title: t }).catch(() => {}); else toast('Link copied'); });
    rest(rSave, () => { const k = order[pi] + ':' + si; const s = store.get('statusSaved', {}); if (s[k]) delete s[k]; else s[k] = true; store.set('statusSaved', s); toast(s[k] ? 'Saved' : 'Removed from saved'); show(); });
    rest(rMore, () => { setPause('menu', true); window.NeedApp.openActionSheet('Status', [{ label: isMine ? 'Delete status' : 'Mute ' + person().name, fn: () => { if (isMine) delBtn.click(); else toast('Muted'); } }, { label: 'Download with watermark', fn: downloadReel }, { label: 'Report', fn: () => toast('Thanks, we will review it') }, { label: 'Cancel', fn: () => {} }]); setTimeout(() => setPause('menu', false), 400); });
    followBtn.addEventListener('click', (e) => { e.stopPropagation(); const id = order[pi]; const fol = window.NeedApp.follows; if (!fol) return; fol[id] = !fol[id]; store.set('follows', fol); document.dispatchEvent(new CustomEvent('follow:change', { detail: { id } })); show(); });
    followBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    audioBtn.addEventListener('click', (e) => { e.stopPropagation(); audioBtn.textContent = audioBtn.textContent === '🔊' ? '🔇' : '🔊'; });
    audioBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    likeBtn.addEventListener('click', () => {
      const key = order[pi] + ':' + si;
      if (statusLikes[key]) delete statusLikes[key]; else statusLikes[key] = true;
      store.set('statusLikes', statusLikes);
      likeBtn.textContent = isLiked() ? '♥' : '♡';
      likeBtn.classList.toggle('on', isLiked());
      likeBtn.setAttribute('aria-pressed', String(isLiked()));
      show.refreshCounts && show.refreshCounts(); rLike.b.classList.toggle('on', isLiked()); rLike.b.firstChild.textContent = isLiked() ? '♥' : '♡';
    });
    replyInput.addEventListener('focus', () => setPause('input', true));
    replyInput.addEventListener('blur', () => setPause('input', false));
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!replyInput.value.trim()) return;
      replyInput.value = ''; replyInput.blur(); toast('Reply sent');
    });
    head.addEventListener('pointerdown', (e) => e.stopPropagation());
    form.addEventListener('pointerdown', (e) => e.stopPropagation());
    function onVisibility() { setPause('hidden', document.hidden); }
    document.addEventListener('visibilitychange', onVisibility);
    function onKey(e) {
      const typing = e.target === replyInput;
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (typing) replyInput.blur(); else close(); }
      else if (typing) return;
      else if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
      else if (e.key === ' ') { e.preventDefault(); setPause('key', !pauses.has('key')); }
    }
    window.addEventListener('keydown', onKey, true);

    show();
    requestAnimationFrame(() => { root.classList.add('open'); closeBtn.focus({ preventScroll: true }); });
  }

  /* ---------- extra profile info ---------- */
  function statusThumb(item, onclick, label) {
    const thumb = item.type === 'image'
      ? h('img', { src: item.src, alt: '', draggable: 'false' })
      : h('span', { class: 'status-thumb-text', style: 'background:' + item.bg }, item.text);
    return h('button', { type: 'button', class: 'status-thumb', 'aria-label': label, onclick }, thumb,
      h('span', { class: 'status-thumb-time', text: ago(new Date(item.date)) }));
  }
  function statusGrid(person) {
    if (!hasStatus(person.id)) return null;
    return h('div', { class: 'profile-posts' },
      h('h3', { text: 'Status updates' }),
      h('div', { class: 'status-grid' }, statuses[person.id].map((it, i) => statusThumb(it, () => openStatus(person.id, i), 'View status ' + (i + 1)))));
  }
  function recentComments(person) {
    const rows = [];
    Object.values(posts).forEach((p) => p.comments.forEach((c) => { if (c.who === person.id) rows.push({ c, p }); }));
    if (!rows.length) return null;
    rows.sort((a, b) => new Date(b.c.date) - new Date(a.c.date));
    return h('div', { class: 'profile-posts' },
      h('h3', { text: 'Recent comments' }),
      rows.slice(0, 6).map(({ c, p }) => h('button', { type: 'button', class: 'profile-post', onclick: () => openComments(p.id) },
        h('span', { class: 'profile-post-title', text: '“' + c.text + '”' }),
        h('span', { class: 'profile-post-time', text: 'on a post by ' + people[p.author].name + ' · ' + ago(new Date(c.date)) }))));
  }

  // The pink ring around the profile photo opens the person's status (grey once everything has been viewed).
  function statusRing(person) {
    if (!hasStatus(person.id)) return avatar(person, 'avatar-xl');
    const btn = h('button', { type: 'button', class: 'status-ring', 'aria-label': 'View status of ' + person.name },
      avatar(person, 'avatar-xl'),
      h('span', { class: 'status-badge', text: '\u25b6 Status' }));
    const paint = () => {
      btn.classList.toggle('seen', allSeen(person.id));
      const mood = window.NeedApp && window.NeedApp.moodFor ? window.NeedApp.moodFor(person.id) : null;
      btn.style.setProperty('--ring-a', mood ? mood.colors[0] : '#9b1b3f');
      btn.style.setProperty('--ring-b', mood ? mood.colors[1] : '#ff8a00');
    };
    paint();
    btn.addEventListener('click', () => openStatus(person.id));
    const onSeen = () => { if (!document.contains(btn)) document.removeEventListener('status:seen', onSeen); else paint(); };
    document.addEventListener('status:seen', onSeen);
    return btn;
  }

  /* ---------- action sheet, report and block ---------- */
  function openActionSheet(title, actions) {
    return openSheet({
      label: title,
      className: 'action-sheet',
      build(panel, api) {
        panel.append(
          h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: title })),
          h('div', { class: 'sheet-body action-list' }, actions.filter(Boolean).map((a) =>
            h('button', { type: 'button', class: 'action' + (a.danger ? ' danger' : ''), onclick: () => { api.close(); setTimeout(a.fn, 60); } }, a.label))));
      }
    });
  }
  function openReport(what) {
    const reasons = ['Spam or scam', 'Harassment or hate', 'False information', 'Nudity or violence', 'Something else'];
    openActionSheet('Report ' + what, reasons.map((r) => ({ label: r, fn: () => {
      const list = store.get('reports', []); list.push({ what, reason: r, date: new Date().toISOString() }); store.set('reports', list);
      toast('Thanks for reporting. We will review it.');
    } })));
  }
  function setBlocked(id, on) {
    if (on) { blocked[id] = true; delete follows[id]; store.set('follows', follows); } else delete blocked[id];
    store.set('blocked', blocked);
    Object.values(posts).forEach(applyVisibility);
    document.dispatchEvent(new CustomEvent('blocked:change', { detail: { id, on } }));
    document.dispatchEvent(new CustomEvent('feed:refilter'));
    toast(on ? 'Blocked @' + people[id].handle : 'Unblocked @' + people[id].handle);
  }

  /* ---------- profile sheet ---------- */
  function openProfile(personId) {
    if (personId === 'me') { openMyProfile(); return; }
    const person = people[personId];
    if (!person) return;
    openSheet({
      label: person.name + ' profile',
      className: 'profile-sheet',
      build(panel, api) {
        const followers = h('strong', { text: fmt(followerCount(person)) });
        const owned = Object.values(posts).filter((p) => p.author === person.id);
        const followBtn = h('button', { type: 'button', class: 'btn btn-primary', 'data-autofocus': '' });
        const msgBtn = h('button', { type: 'button', class: 'btn btn-outline', onclick: () => window.NeedApp.openChat && window.NeedApp.openChat(person.id) }, 'Message');
        const paintFollow = () => {
          const on = !!follows[person.id];
          followBtn.textContent = on ? 'Following' : 'Follow';
          followBtn.classList.toggle('btn-outline', on);
          followBtn.classList.toggle('btn-primary', !on);
          followBtn.setAttribute('aria-pressed', String(on));
          followers.textContent = fmt(followerCount(person));
        };
        followBtn.addEventListener('click', () => {
          follows[person.id] = !follows[person.id];
          if (!follows[person.id]) delete follows[person.id];
          store.set('follows', follows);
          paintFollow();
          document.dispatchEvent(new CustomEvent('follow:change', { detail: { id: person.id } }));
        });
        paintFollow();

        const body = h('div', { class: 'sheet-body profile-body' },
          statusRing(person),
          h('h2', { class: 'profile-name', text: person.name }),
          h('p', { class: 'profile-handle', text: '@' + person.handle }),
          h('p', { class: 'profile-bio' }, richText(person.bio || '')),
          window.NeedApp.profileExtras ? window.NeedApp.profileExtras(person) : null,
          h('ul', { class: 'profile-meta' },
            person.location ? h('li', { text: '📍 ' + person.location }) : null,
            person.joined ? h('li', { text: '📅 Joined ' + person.joined }) : null),
          h('div', { class: 'profile-stats' },
            h('div', null, h('strong', { text: String(owned.length) }), h('span', { text: 'Posts' })),
            h('div', null, followers, h('span', { text: 'Followers' })),
            h('div', null, h('strong', { text: fmt(followingCount(person)) }), h('span', { text: 'Following' }))),
          isBlocked(person.id) ? h('p', { class: 'status-note', text: 'You blocked this account. Their posts are hidden from your feed.' }) : null,
          h('div', { class: 'profile-actions two' }, followBtn, msgBtn),
          statusGrid(person),
          recentComments(person),
          owned.length ? h('div', { class: 'profile-posts' },
            h('h3', { text: 'Posts' }),
            owned.map((p) => h('button', { type: 'button', class: 'profile-post', onclick: () => { api.close(); closeAllSheets(); goToPost(p.id); } },
              h('span', { class: 'profile-post-title', text: postLabel(p) }),
              h('span', { class: 'profile-post-time', text: ago(p.date) }))))
            : null);
        const moreBtn = h('button', { type: 'button', class: 'sheet-more', 'aria-label': 'More options for ' + person.name }, svgIcon(ICON.more));
        moreBtn.addEventListener('click', () => openActionSheet(person.name, [
          { label: isBlocked(person.id) ? 'Unblock @' + person.handle : 'Block @' + person.handle, danger: !isBlocked(person.id), fn: () => setBlocked(person.id, !isBlocked(person.id)) },
          { label: 'Report @' + person.handle, danger: true, fn: () => openReport('@' + person.handle) },
          { label: 'Copy profile link', fn: () => { try { navigator.clipboard.writeText(location.href.split('#')[0] + '#u-' + person.handle).then(() => toast('Link copied')); } catch (_) { toast('Could not copy'); } } }
        ]));
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Profile' })), moreBtn, body);
        return [];
      }
    });
  }
  function closeAllSheets() { [...sheetStack].forEach((s) => s.close()); }

  /* ---------- comments sheet ---------- */
  function openComments(postId) {
    if (window.NeedApp && window.NeedApp.nestedComments) return window.NeedApp.nestedComments(postId);
    const post = posts[postId];
    if (!post) return;
    openSheet({
      label: 'Comments',
      className: 'comments-sheet',
      build(panel) {
        const title = h('h2', { class: 'sheet-title' });
        const list = h('ul', { class: 'comment-list' });
        const empty = h('p', { class: 'comment-empty', text: 'No comments yet. Be the first to comment.' });
        const body = h('div', { class: 'sheet-body' }, list, empty);
        const input = h('input', { type: 'text', class: 'comment-input', placeholder: 'Add a comment…', maxlength: '500', 'aria-label': 'Add a comment', enterkeyhint: 'send', 'data-autofocus': '' });

        const visible = () => post.comments.filter((c) => !isBlocked(c.who));
        function paint() {
          const items = visible();
          title.textContent = 'Comments (' + items.length + ')';
          empty.hidden = items.length > 0;
          list.replaceChildren(...items.map((c) => {
            const who = people[c.who] || people.me;
            const baseLikes = (c.id.split('').reduce((n, ch) => n + ch.charCodeAt(0), 0)) % 9;
            const likeBtn = h('button', { type: 'button', class: 'comment-act' + (commentLikes[c.id] ? ' on' : ''), 'aria-pressed': String(!!commentLikes[c.id]) },
              commentLikes[c.id] ? '♥' : '♡', ' ', String(baseLikes + (commentLikes[c.id] ? 1 : 0)));
            likeBtn.addEventListener('click', () => {
              if (commentLikes[c.id]) delete commentLikes[c.id]; else commentLikes[c.id] = true;
              store.set('commentLikes', commentLikes); paint();
            });
            const replyBtn = h('button', { type: 'button', class: 'comment-act' }, 'Reply');
            replyBtn.addEventListener('click', () => { input.value = '@' + who.handle + ' '; input.dispatchEvent(new Event('input')); input.focus(); });
            const delBtn = c.who === 'me' ? h('button', { type: 'button', class: 'comment-act danger' }, 'Delete') : null;
            if (delBtn) delBtn.addEventListener('click', () => {
              post.comments = post.comments.filter((x) => x.id !== c.id);
              if (myComments[postId]) { myComments[postId] = myComments[postId].filter((x) => x.id !== c.id); if (!myComments[postId].length) delete myComments[postId]; store.set('comments', myComments); }
              if (post.mine) persistMyPosts();
              paint();
            });
            return h('li', { class: 'comment' },
              h('button', { type: 'button', class: 'comment-avatar', 'aria-label': who.name + ' profile', onclick: () => openProfile(who.id) }, avatar(who)),
              h('div', { class: 'comment-main' },
                h('div', { class: 'comment-top' },
                  h('span', { class: 'comment-name', text: who.name }),
                  h('time', { class: 'comment-time', datetime: c.date, text: ago(new Date(c.date)) })),
                h('p', { class: 'comment-text' }, richText(c.text)),
                h('div', { class: 'comment-actions' }, likeBtn, replyBtn, delBtn)));
          }));
          updateCounts(postId);
        }

        const send = h('button', { type: 'submit', class: 'btn btn-primary btn-send', disabled: true }, 'Post');
        input.addEventListener('input', () => { send.disabled = !input.value.trim(); });
        const form = h('form', { class: 'comment-form', autocomplete: 'off' }, input, send);
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const text = input.value.trim();
          if (!text) return;
          const c = { id: postId + '-m' + Date.now(), who: 'me', text, date: new Date().toISOString() };
          post.comments.unshift(c);
          (myComments[postId] = myComments[postId] || []).unshift(c);
          store.set('comments', myComments);
          input.value = ''; send.disabled = true;
          paint();
          body.scrollTop = 0;
          document.dispatchEvent(new CustomEvent('comment:added', { detail: { postId, comment: c } }));
        });
        const onExternal = () => { if (!document.contains(body)) document.removeEventListener('comments:changed', onExternal); else paint(); };
        document.addEventListener('comments:changed', onExternal);

        panel.append(h('div', { class: 'sheet-head' }, title), body, form);
        paint();
        return [];
      }
    });
  }

  /* ---------- rich text (#hashtags and @mentions) ---------- */
  function richText(str) {
    const frag = document.createDocumentFragment();
    const re = /(#[\p{L}\p{N}_]+|@[a-z0-9_]+)/giu;
    let last = 0; let m;
    while ((m = re.exec(str))) {
      if (m.index > last) frag.append(str.slice(last, m.index));
      const tok = m[0];
      if (tok[0] === '#') {
        frag.append(h('button', { type: 'button', class: 'hashtag', onclick: (e) => { e.stopPropagation(); openSearch(tok); } }, tok));
      } else {
        const handle = tok.slice(1).toLowerCase();
        const person = Object.values(people).find((x) => x.handle === handle);
        frag.append(person ? h('button', { type: 'button', class: 'mention', onclick: (e) => { e.stopPropagation(); openProfile(person.id); } }, tok) : tok);
      }
      last = m.index + tok.length;
    }
    if (last < str.length) frag.append(str.slice(last));
    return frag;
  }

  /* ---------- inline icons ---------- */
  function svgIcon(paths, cls) {
    const ns = 'http://www.w3.org/2000/svg';
    const el = document.createElementNS(ns, 'svg');
    el.setAttribute('viewBox', '0 0 24 24'); el.setAttribute('aria-hidden', 'true'); el.setAttribute('class', 'ico ' + (cls || ''));
    paths.forEach((d) => { const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); el.append(p); });
    return el;
  }
  const ICON = {
    bookmark: ['M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z'],
    more: ['M5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', 'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', 'M19 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z']
  };

  /* ---------- post wiring ---------- */
  function updateCounts(postId) {
    const p = posts[postId];
    if (!p) return;
    const like = p.el.querySelector('.act-like');
    like.classList.toggle('liked', !!liked[postId]);
    like.setAttribute('aria-pressed', String(!!liked[postId]));
    like.setAttribute('aria-label', liked[postId] ? 'Unlike' : 'Like');
    like.querySelector('.count').textContent = fmt(likeCount(p));
    p.el.querySelector('.act-comment .count').textContent = fmt(p.comments.filter((c) => !isBlocked(c.who)).length);
    const save = p.el.querySelector('.act-save');
    if (save) {
      save.classList.toggle('on', !!saved[postId]);
      save.setAttribute('aria-pressed', String(!!saved[postId]));
      save.setAttribute('aria-label', saved[postId] ? 'Remove from saved' : 'Save post');
    }
  }

  function gallery(images) {
    const track = h('div', { class: 'gal-track' }, images.map((src, i) => h('img', { src, alt: 'Photo ' + (i + 1) + ' of ' + images.length, draggable: 'false' })));
    const count = h('span', { class: 'gal-count', text: '1/' + images.length });
    const dots = h('div', { class: 'gal-dots' }, images.map((_, i) => h('i', { class: i ? '' : 'on' })));
    track.addEventListener('scroll', () => {
      const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      count.textContent = (i + 1) + '/' + images.length;
      [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
    }, { passive: true });
    return h('div', { class: 'Post_pic photo multi', role: 'group', 'aria-roledescription': 'carousel', 'aria-label': images.length + ' photos' }, track, count, dots);
  }

  function buildPostEl(p) {
    const a = people[p.author];
    return h('article', { class: 'Post', 'data-id': p.id, 'data-author': p.author },
      h('div', { class: 'post_meta' },
        h('img', { class: 'post_avatar', src: a.avatar, alt: '' }),
        h('div', { class: 'post_who' },
          h('span', { class: 'post_name', text: a.name }),
          h('span', { class: 'post_handle', text: '@' + a.handle }), h('span', { class: 'post_dot', 'aria-hidden': 'true', text: '·' }),
          h('time', { class: 'post_time', datetime: p.date.toISOString(), text: ago(p.date) }))),
      h('div', { class: 'post_head' },
        p.title ? h('h1', { text: p.title }) : null,
        p.text ? h('p', { class: 'post_text', text: p.text }) : h('p', { class: 'post_text', hidden: true })),
      (p.images && p.images.length > 1) ? gallery(p.images) : (p.image ? h('div', { class: 'Post_pic photo' }, h('img', { src: p.image, alt: 'Post photo' })) : null),
      h('div', { class: 'icon' },
        h('button', { type: 'button', class: 'act act-like', 'aria-pressed': 'false', 'aria-label': 'Like' }, h('img', { src: 'assets/icons/1794889108399.jpg', alt: '' }), h('span', { class: 'act-label', text: 'like' }), h('span', { class: 'count', 'data-count': 'like', text: '0' })),
        h('button', { type: 'button', class: 'act act-comment', 'aria-label': 'Comments' }, h('img', { src: 'assets/icons/chat.png', alt: '' }), h('span', { class: 'act-label', text: 'comment' }), h('span', { class: 'count', 'data-count': 'comment', text: '0' })),
        h('button', { type: 'button', class: 'act act-share', 'aria-label': 'Share' }, h('img', { src: 'assets/icons/send.png', alt: '' }), h('span', { class: 'act-label', text: 'share' }))));
  }

  function feedEl() { return document.querySelector('.feed'); }
  function insertPostEl(p, position) {
    const feed = feedEl();
    if (position === 'start') {
      const top = feed.querySelector('.feed-anchor') || feed.querySelector('.feed-top');
      if (top) top.after(p.el); else feed.prepend(p.el);
    } else {
      const end = document.getElementById('feed-end');
      if (end) feed.insertBefore(p.el, end); else feed.append(p.el);
    }
  }

  function persistMyPosts() {
    const arr = Object.values(posts).filter((p) => p.mine).sort((a, b) => b.date - a.date).map((p) => ({
      id: p.id, text: p.text, image: p.image, images: p.images && p.images.length > 1 ? p.images : null, date: p.date.toISOString(), extraLikes: p.extraLikes || 0,
      poll: p.poll || null, video: p.video || null, audio: p.audio || null, unlockAt: p.unlockAt ? new Date(p.unlockAt).toISOString() : null,
      comments: p.comments.filter((c) => c.who !== 'me')
    }));
    return store.setSafe('myPosts', arr);
  }

  function applyVisibility(p) {
    p.el.hidden = !!hidden[p.id] || isBlocked(p.author);
  }

  const postLabel = (p) => p.title || (p.text ? p.text.slice(0, 80) : (p.video ? 'Video post' : p.audio ? 'Voice post' : p.images && p.images.length > 1 ? p.images.length + ' photos' : 'Photo post'));

  function addPost(data, opts) {
    const position = (opts && opts.position) || 'end';
    const p = {
      id: data.id, author: data.author, date: data.date instanceof Date ? data.date : new Date(data.date),
      title: data.title || '', text: data.text || '', images: data.images && data.images.length ? data.images.slice(0, 6) : (data.image ? [data.image] : []), image: (data.images && data.images[0]) || data.image || null,
      baseLikes: data.baseLikes || 0, extraLikes: data.extraLikes || 0,
      comments: data.comments || [], mine: data.author === 'me',
      poll: data.poll || null, video: data.video || null, audio: data.audio || null,
      unlockAt: data.unlockAt ? new Date(data.unlockAt).getTime() : null
    };
    const mineC = myComments[p.id];
    if (mineC) p.comments.unshift(...mineC);
    p.el = buildPostEl(p);
    posts[p.id] = p;
    insertPostEl(p, position);
    wirePost(p);
    if (window.NeedTime && window.NeedTime.refresh) window.NeedTime.refresh();
    document.dispatchEvent(new CustomEvent('post:added', { detail: { id: p.id } }));
    return p;
  }

  function removePost(id, options) {
    const p = posts[id];
    if (!p) return;
    p.el.remove();
    delete posts[id];
    delete liked[id]; delete saved[id]; delete hidden[id]; delete myComments[id];
    store.set('liked', liked); store.set('saved', saved); store.set('hidden', hidden); store.set('comments', myComments);
    if (p.mine) persistMyPosts();
    document.dispatchEvent(new CustomEvent('post:removed', { detail: { id, preserveMedia: !!(options && options.preserveMedia), media: [p.video && p.video.id, p.audio && p.audio.id].filter(Boolean) } }));
  }

  function wirePost(p) {
    // posts written by me or already persisted
    if (!p.mine) p.mine = p.author === 'me';
    const myC = myComments[p.id];
    if (myC && !p.comments.some((c) => c.id === myC[0].id)) p.comments.unshift(...myC);

    p.el.querySelector('.act-like').addEventListener('click', (e) => {
      liked[p.id] = !liked[p.id];
      if (!liked[p.id]) delete liked[p.id];
      store.set('liked', liked);
      updateCounts(p.id);
      document.dispatchEvent(new CustomEvent('like:change', { detail: { id: p.id, on: !!liked[p.id] } }));
      if (liked[p.id]) {
        const b = e.currentTarget; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
      }
    });
    p.el.querySelector('.act-comment').addEventListener('click', () => openComments(p.id));
    p.el.querySelector('.act-share').addEventListener('click', async () => {
      const url = location.href.split('#')[0] + '#' + p.id;
      try {
        if (navigator.share) { await navigator.share({ title: people[p.author].name, text: p.title || p.text.slice(0, 80), url }); return; }
        await navigator.clipboard.writeText(url);
        toast('Link copied');
      } catch (err) {
        if (!err || err.name !== 'AbortError') toast('Could not share');
      }
    });

    // save (bookmark) button
    const saveBtn = h('button', { type: 'button', class: 'act act-save', 'aria-pressed': 'false', 'aria-label': 'Save post' }, svgIcon(ICON.bookmark));
    p.el.querySelector('.icon').append(saveBtn);
    saveBtn.addEventListener('click', () => {
      if (saved[p.id]) delete saved[p.id]; else saved[p.id] = true;
      store.set('saved', saved);
      updateCounts(p.id);
      toast(saved[p.id] ? 'Saved to your bookmarks' : 'Removed from saved');
      document.dispatchEvent(new CustomEvent('saved:change'));
    });

    if (!p.el.querySelector('.post_handle')) {
      const t = p.el.querySelector('.post_time');
      if (t && people[p.author]) t.before(h('span', { class: 'post_handle', text: '@' + people[p.author].handle }), h('span', { class: 'post_dot', 'aria-hidden': 'true', text: '·' }));
    }
    // header row: author (opens profile) + "more" menu
    const meta = p.el.querySelector('.post_meta');
    const top = h('div', { class: 'post_top' });
    meta.before(top);
    const more = h('button', { type: 'button', class: 'post_more', 'aria-label': 'More options', 'aria-haspopup': 'dialog' }, svgIcon(ICON.more));
    top.append(meta, more);
    more.addEventListener('click', () => document.dispatchEvent(new CustomEvent('post:menu', { detail: { id: p.id } })));
    meta.setAttribute('role', 'button');
    meta.setAttribute('tabindex', '0');
    meta.setAttribute('aria-label', 'Open profile of ' + people[p.author].name);
    const open = () => openProfile(p.author);
    meta.addEventListener('click', open);
    meta.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });

    // rich text + see more / see less
    const text = p.el.querySelector('.post_text');
    if (p.text) text.replaceChildren(richText(p.text));
    const toggle = h('button', { type: 'button', class: 'see_more', 'aria-expanded': 'false', hidden: true }, 'See more');
    text.after(toggle);
    toggle.addEventListener('click', () => {
      const isOpen = text.classList.toggle('expanded');
      toggle.textContent = isOpen ? 'See less' : 'See more';
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
    p.measure = () => {
      if (text.classList.contains('expanded') || text.hidden) return;
      toggle.hidden = !(text.scrollHeight > text.clientHeight + 1);
    };
    updateCounts(p.id);
    applyVisibility(p);
    requestAnimationFrame(p.measure);
  }

  // my own posts (saved on this device), newest first
  store.get('myPosts', []).slice().reverse().forEach((d) => addPost({ ...d, author: 'me', baseLikes: 0 }, { position: 'start' }));
  Object.values(posts).forEach((p) => { if (!p.mine) wirePost(p); });

  const measureAll = () => Object.values(posts).forEach((p) => p.measure && p.measure());
  measureAll();
  window.addEventListener('resize', measureAll);
  window.addEventListener('load', measureAll);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureAll);

  function goToPost(postId) {
    const p = posts[postId];
    if (!p) return;
    if (p.el.hidden) { delete hidden[p.id]; store.set('hidden', hidden); applyVisibility(p); document.dispatchEvent(new CustomEvent('feed:refilter')); }
    p.el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    p.el.classList.remove('flash'); void p.el.offsetWidth; p.el.classList.add('flash');
    setTimeout(() => p.el.classList.remove('flash'), 1800);
  }
  // open a shared link like index.html#p3
  if (/^#[a-z]\w*$/i.test(location.hash)) setTimeout(() => goToPost(location.hash.slice(1)), 300);

  /* ---------- rail tiles -> profile ---------- */
  document.addEventListener('tile:select', (e) => { if (window.NeedApp && window.NeedApp.railMode !== 'people') return; const id = 't' + e.detail.index; if (hasStatus(id)) openStatus(id); else openProfile(id); });

  /* ---------- search ---------- */
  const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  // normalized string with a map back to original indices (for highlighting)
  function normMap(str) {
    let out = ''; const map = [];
    for (let i = 0; i < str.length; i++) {
      const n = norm(str[i]);
      for (let k = 0; k < n.length; k++) { out += n[k]; map.push(i); }
    }
    return { out, map };
  }

  function editDistance1(a, b) { // true when Damerau-Levenshtein distance <= 1 (typo, missing/extra letter, swapped letters)
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    if (a.length === b.length) {
      if (a.slice(i + 1) === b.slice(i + 1)) return true; // substitution
      return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); // swap
    }
    return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1); // insertion / deletion
  }

  // score one token against a field; 0 = no match
  function tokenScore(token, field, weight) {
    if (!field) return 0;
    const f = norm(field);
    const words = f.split(/[^a-z0-9]+/).filter(Boolean);
    if (words.some((w) => w === token)) return weight * 3;
    if (words.some((w) => w.startsWith(token))) return weight * 2;
    if (f.includes(token)) return weight;
    if (token.length >= 4 && words.some((w) => editDistance1(token, w) || (w.length > 4 && editDistance1(token, w.slice(0, token.length))))) return weight * 0.5;
    return 0;
  }
  function scoreFields(tokens, fields) {
    let total = 0;
    for (const t of tokens) {
      let best = 0;
      for (const [text, weight] of fields) best = Math.max(best, tokenScore(t, text, weight));
      if (!best) return 0; // every word must match something
      total += best;
    }
    return total;
  }

  function highlight(text, tokens, max) {
    const { out, map } = normMap(text);
    const ranges = [];
    tokens.forEach((t) => {
      let from = 0; let idx;
      while ((idx = out.indexOf(t, from)) !== -1) { ranges.push([map[idx], map[idx + t.length - 1] + 1]); from = idx + t.length; }
    });
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [];
    ranges.forEach((r) => {
      const last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push(r.slice());
    });
    let start = 0; let end = text.length; let prefix = ''; let suffix = '';
    if (max && text.length > max) {
      const first = merged.length ? merged[0][0] : 0;
      start = Math.max(0, first - Math.floor(max / 3));
      end = Math.min(text.length, start + max);
      if (start > 0) prefix = '…';
      if (end < text.length) suffix = '…';
    }
    const frag = document.createDocumentFragment();
    if (prefix) frag.append(prefix);
    let pos = start;
    merged.forEach(([a, b]) => {
      if (b <= start || a >= end) return;
      const s = Math.max(a, start); const e = Math.min(b, end);
      if (s > pos) frag.append(text.slice(pos, s));
      frag.append(h('mark', { text: text.slice(s, e) }));
      pos = e;
    });
    if (pos < end) frag.append(text.slice(pos, end));
    if (suffix) frag.append(suffix);
    return frag;
  }

  function trending() {
    const counts = {};
    Object.values(posts).forEach((p) => {
      if (p.el.hidden || (p.unlockAt && p.unlockAt > Date.now())) return;
      (p.text.match(/#[\p{L}\p{N}_]+/gu) || []).forEach((t) => { const k = t.toLowerCase(); counts[k] = (counts[k] || 0) + 1; });
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t]) => t);
  }

  function search(query) {
    const tokens = norm(query).split(/[^a-z0-9]+/).filter(Boolean);
    if (!tokens.length) return null;
    const result = { tokens, people: [], posts: [], comments: [] };
    Object.values(people).forEach((p) => {
      if (p.id === 'me' || isBlocked(p.id)) return;
      const s = scoreFields(tokens, [[p.name, 5], [p.handle, 4], [p.location, 2], [p.bio, 1]]);
      if (s) result.people.push({ item: p, score: s + Math.log10(p.followers + 1) * 0.1 });
    });
    Object.values(posts).forEach((p) => {
      if (p.el.hidden || isBlocked(p.author) || (p.unlockAt && p.unlockAt > Date.now())) return;
      const s = scoreFields(tokens, [[people[p.author].name, 3], [p.title, 3], [p.text, 1]]);
      if (s) result.posts.push({ item: p, score: s });
      p.comments.forEach((c) => {
        if (isBlocked(c.who)) return;
        const cs = scoreFields(tokens, [[c.text, 2], [(people[c.who] || people.me).name, 2]]);
        if (cs) result.comments.push({ item: c, post: p, score: cs });
      });
    });
    ['people', 'posts', 'comments'].forEach((k) => result[k].sort((a, b) => b.score - a.score));
    if (window.NeedApp.searchFilter) window.NeedApp.searchFilter(result);
    return result;
  }

  let searchApi = null;
  function openSearch(initialQuery) {
    if (searchApi) { if (typeof initialQuery === 'string') searchApi.setQuery(initialQuery); return; }
    const opener = document.activeElement;
    let tab = 'all';
    let query = '';
    let debounce;

    const input = h('input', { type: 'search', class: 'search-input', placeholder: 'Search people, posts and comments', 'aria-label': 'Search', enterkeyhint: 'search', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    const clear = h('button', { type: 'button', class: 'search-clear', 'aria-label': 'Clear search', hidden: true }, '×');
    const back = h('button', { type: 'button', class: 'search-back', 'aria-label': 'Close search' }, '←');
    const tabsEl = h('div', { class: 'search-tabs', role: 'tablist' });
    const results = h('div', { class: 'search-results' });
    const live = h('p', { class: 'sr-only', 'aria-live': 'polite' });
    const screen = h('div', { class: 'search-screen', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Search' },
      h('div', { class: 'search-bar' }, back, h('div', { class: 'search-field' }, input, clear)),
      tabsEl, results, live);
    screen.style.zIndex = '2500';
    document.body.append(screen);
    requestAnimationFrame(() => requestAnimationFrame(() => { screen.classList.add('open'); input.focus(); }));

    const closeSearch = () => {
      screen.classList.remove('open');
      setTimeout(() => screen.remove(), 250);
      searchApi = null;
      document.removeEventListener('keydown', onKey);
      if (opener && opener.focus) try { opener.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
    };
    searchApi = { close: closeSearch, setQuery: (q) => { input.value = q; onInput(true); } };
    const onKey = (e) => { if (e.key === 'Escape' && !e.defaultPrevented && !sheetStack.length) { e.preventDefault(); closeSearch(); } };
    document.addEventListener('keydown', onKey);
    back.addEventListener('click', closeSearch);

    /* recents */
    const recents = () => store.get('recent', []);
    function remember(q) {
      q = q.trim();
      if (!q) return;
      const list = recents().filter((r) => r.toLowerCase() !== q.toLowerCase());
      list.unshift(q);
      store.set('recent', list.slice(0, 8));
    }

    /* result rows */
    function personRow(p, tokens) {
      const follow = h('button', { type: 'button', class: 'btn btn-small', 'aria-label': 'Follow ' + p.name });
      const paint = () => {
        const on = !!follows[p.id];
        follow.textContent = on ? 'Following' : 'Follow';
        follow.classList.toggle('btn-outline', on);
        follow.classList.toggle('btn-primary', !on);
      };
      paint();
      follow.addEventListener('click', (e) => {
        e.stopPropagation();
        follows[p.id] = !follows[p.id]; if (!follows[p.id]) delete follows[p.id];
        store.set('follows', follows); paint();
      });
      const row = h('div', { class: 'result result-person', role: 'button', tabindex: '0' },
        avatar(p, 'avatar-md'),
        h('div', { class: 'result-main' },
          h('div', { class: 'result-title' }, tokens ? highlight(p.name, tokens) : p.name),
          h('div', { class: 'result-sub' }, tokens ? [highlight('@' + p.handle, tokens), ' · ', highlight(p.location, tokens)] : '@' + p.handle + ' · ' + fmt(followerCount(p)) + ' followers'),
          p.bio && tokens ? h('div', { class: 'result-snippet' }, highlight(p.bio, tokens, 90)) : null),
        follow);
      activate(row, () => { remember(query); openProfile(p.id); });
      return row;
    }
    function postRow(p, tokens) {
      const row = h('div', { class: 'result result-post', role: 'button', tabindex: '0' },
        avatar(people[p.author], 'avatar-md'),
        h('div', { class: 'result-main' },
          h('div', { class: 'result-title' }, highlight(people[p.author].name, tokens), h('span', { class: 'result-time', text: ' · ' + ago(p.date) })),
          p.title ? h('div', { class: 'result-snippet strong' }, highlight(p.title, tokens)) : null,
          p.text ? h('div', { class: 'result-snippet' }, highlight(p.text, tokens, 140)) : null,
          h('div', { class: 'result-sub', text: fmt(likeCount(p)) + ' likes · ' + fmt(p.comments.length) + ' comments' })));
      activate(row, () => { remember(query); closeSearch(); setTimeout(() => goToPost(p.id), 260); });
      return row;
    }
    function commentRow(c, p, tokens) {
      const who = people[c.who] || people.me;
      const row = h('div', { class: 'result result-comment', role: 'button', tabindex: '0' },
        avatar(who, 'avatar-md'),
        h('div', { class: 'result-main' },
          h('div', { class: 'result-title' }, highlight(who.name, tokens), h('span', { class: 'result-time', text: ' · ' + ago(new Date(c.date)) })),
          h('div', { class: 'result-snippet' }, highlight(c.text, tokens, 140)),
          h('div', { class: 'result-sub', text: 'on a post by ' + people[p.author].name })));
      activate(row, () => { remember(query); openComments(p.id); });
      return row;
    }
    function activate(el, fn) {
      el.addEventListener('click', fn);
      el.addEventListener('keydown', (e) => { if (e.target === el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fn(); } });
    }

    /* views */
    function renderEmpty() {
      tabsEl.hidden = true;
      const list = recents();
      const suggested = Object.values(people).filter((p) => p.id !== 'me').sort((a, b) => b.followers - a.followers).slice(0, 6);
      const extras = window.NeedApp.searchEmptyExtras ? window.NeedApp.searchEmptyExtras((q) => { input.value = q; onInput(true); }) : [];
      results.replaceChildren(
        ...extras,
        list.length ? h('section', { class: 'search-section' },
          h('div', { class: 'search-section-head' }, h('h3', { text: 'Recent' }),
            h('button', { type: 'button', class: 'link-btn', onclick: () => { store.set('recent', []); renderEmpty(); } }, 'Clear all')),
          list.map((r) => h('div', { class: 'recent' },
            h('button', { type: 'button', class: 'recent-term', onclick: () => { input.value = r; onInput(true); } }, '🕓  ' + r),
            h('button', { type: 'button', class: 'recent-x', 'aria-label': 'Remove ' + r, onclick: () => { store.set('recent', recents().filter((x) => x !== r)); renderEmpty(); } }, '×')))) : null,
        h('section', { class: 'search-section' }, h('div', { class: 'search-section-head' }, h('h3', { text: 'Suggested people' })),
          suggested.map((p) => personRow(p, null))),
        h('section', { class: 'search-section' }, h('div', { class: 'search-section-head' }, h('h3', { text: trending().length ? 'Trending topics' : 'Try searching' })),
          h('div', { class: 'chips' }, (trending().length ? trending() : ['Lagos', 'developer', 'fuel prices', 'search', 'community']).map((c) =>
            h('button', { type: 'button', class: 'chip', onclick: () => { input.value = c; onInput(true); } }, c)))));
      Array.from(results.childNodes).forEach((n) => { if (n.nodeType === 3 && n.textContent === 'null') n.remove(); });
      live.textContent = '';
    }

    function renderResults() {
      const r = search(query);
      if (!r) { renderEmpty(); return; }
      const ex = window.NeedApp.searchExtras ? window.NeedApp.searchExtras(query, r.tokens) : [];
      const fbar = window.NeedApp.searchFilterBar ? window.NeedApp.searchFilterBar(() => renderResults(), query) : null;
      const counts = { all: r.people.length + r.posts.length + r.comments.length, people: r.people.length, posts: r.posts.length, comments: r.comments.length };
      ex.forEach((e) => { counts[e.key] = e.rows.length; counts.all += e.rows.length; });
      tabsEl.hidden = false;
      tabsEl.replaceChildren(...[['all', 'All'], ['people', 'People'], ['posts', 'Posts'], ['comments', 'Comments']].concat(ex.map((e) => [e.key, e.label])).map(([k, label]) =>
        h('button', { type: 'button', class: 'tab' + (tab === k ? ' active' : ''), role: 'tab', 'aria-selected': String(tab === k), onclick: () => { tab = k; renderResults(); } },
          label, h('span', { class: 'tab-count', text: String(counts[k]) }))));
      live.textContent = counts.all + ' results';

      if (!counts.all) {
        results.replaceChildren(...[fbar, h('div', { class: 'search-none' },
          h('div', { class: 'search-none-icon', 'aria-hidden': 'true', text: '🔍' }),
          h('h3', { text: 'No results for “' + query.trim() + '”' }),
          h('p', { text: 'Check the spelling or try a different word, a name, a place or a topic.' }))].filter(Boolean));
        return;
      }
      const sections = [];
      const add = (key, title, rows, build) => {
        if (tab !== 'all' && tab !== key) return;
        if (!rows.length) { if (tab === key) sections.push(h('p', { class: 'search-none-small', text: 'No ' + key + ' match “' + query.trim() + '”.' })); return; }
        const limit = tab === 'all' ? 3 : rows.length;
        sections.push(h('section', { class: 'search-section' },
          h('div', { class: 'search-section-head' }, h('h3', { text: title }),
            tab === 'all' && rows.length > limit ? h('button', { type: 'button', class: 'link-btn', onclick: () => { tab = key; renderResults(); } }, 'See all ' + rows.length) : null),
          rows.slice(0, limit).map(build)));
      };
      add('people', 'People', r.people, (x) => personRow(x.item, r.tokens));
      add('posts', 'Posts', r.posts, (x) => postRow(x.item, r.tokens));
      add('comments', 'Comments', r.comments, (x) => commentRow(x.item, x.post, r.tokens));
      ex.forEach((e) => add(e.key, e.title, e.rows, (x) => x));
      results.replaceChildren(...[fbar].concat(sections).filter(Boolean));
      results.scrollTop = 0;
    }

    function onInput(immediate) {
      query = input.value;
      clear.hidden = !query;
      clearTimeout(debounce);
      const run = () => { tab = 'all'; renderResults(); };
      if (immediate === true) run(); else debounce = setTimeout(run, 120);
    }
    input.addEventListener('input', onInput);
    clear.addEventListener('click', () => { input.value = ''; onInput(true); input.focus(); });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); remember(input.value); clearTimeout(debounce); query = input.value; renderResults(); input.blur(); }
    });
    renderEmpty();
    if (typeof initialQuery === 'string' && initialQuery) { input.value = initialQuery; onInput(true); }
    // refresh follow/like data if a profile changes while search is open
    document.addEventListener('follow:change', () => { if (searchApi) (query.trim() ? renderResults() : renderEmpty()); });
  }

  /* ---------- notifications ---------- */
  const seedNotifs = [
    { id: 'n1', type: 'follow', who: 't2', text: 'started following you', ago: 10, target: ['profile', 't2'] },
    { id: 'n2', type: 'comment', who: 't3', text: 'commented on a post by NEED For Softwares: “Jobs and welfare first.”', ago: 35, target: ['comments', 'p1'] },
    { id: 'n3', type: 'system', who: 'a-ai', text: 'Welcome to NEED! Tap any circle on the top or right edge to meet people in the community.', ago: 70, target: ['search'] },
    { id: 'n4', type: 'follow', who: 't19', text: 'started following you', ago: 60 * 26, target: ['profile', 't19'] },
    { id: 'n5', type: 'post', who: 'a-helectric', text: 'shared a new post', ago: 60 * 48, target: ['post', 'p3'] },
    { id: 'n6', type: 'post', who: 'a-need', text: 'shared a new post', ago: 60 * 72, target: ['post', 'p4'] }
  ].map((n) => ({ ...n, date: mins(n.ago) }));
  const dynNotifs = store.get('notifsDyn', []);
  let notifications = [];
  const deletedN = store.get('notifDeleted', []);
  function rebuildNotifs() {
    const muted = store.get('notifMuted', []);
    notifications = dynNotifs.concat(seedNotifs).filter((n) => !isBlocked(n.who) && !deletedN.includes(n.id) && !muted.includes(n.who)).sort((a, b) => new Date(b.date) - new Date(a.date));
  }
  const readIds = store.get('read', ['n4', 'n5', 'n6']); // older items start as read
  rebuildNotifs();
  const unreadCount = () => notifications.filter((n) => !readIds.includes(n.id)).length;
  const bellImg = document.querySelector('[data-nav="notifications"]');
  const bellUnreadSrc = bellImg ? bellImg.getAttribute('src') : '';
  function paintBell() {
    if (!bellImg) return;
    const n = unreadCount();
    // the original icon has a "1" badge baked in; once everything is read we switch to the plain bell
    bellImg.setAttribute('src', n ? bellUnreadSrc : 'assets/icons/bell.svg');
    bellImg.setAttribute('alt', n ? 'Notifications, ' + n + ' unread' : 'Notifications');
  }
  paintBell();

  // used by the activity engine and the app itself: { type, who, text, target }
  function pushNotification(n) {
    if (isBlocked(n.who)) return;
    const item = { id: 'd' + Date.now() + Math.random().toString(36).slice(2, 6), date: new Date().toISOString(), ...n };
    dynNotifs.unshift(item);
    if (dynNotifs.length > 60) dynNotifs.length = 60;
    store.set('notifsDyn', dynNotifs);
    rebuildNotifs(); paintBell();
    document.dispatchEvent(new CustomEvent('notif:new', { detail: item }));
  }

  function runTarget(target) {
    const [kind, id] = target || [];
    if (window.NeedApp.runTargetExtra && window.NeedApp.runTargetExtra(kind, id)) return;
    if (kind === 'profile') openProfile(id);
    else if (kind === 'comments') openComments(id);
    else if (kind === 'post') { closeAllSheets(); goToPost(id); }
    else if (kind === 'search') { closeAllSheets(); openSearch(); }
    else if (kind === 'chat') { window.NeedApp.openChat && window.NeedApp.openChat(id); }
  }

  function openNotifications() {
    if (window.NeedApp.openNotificationCenter) return window.NeedApp.openNotificationCenter();
    openSheet({
      label: 'Notifications',
      className: 'notif-sheet',
      build(panel) {
        const markAll = h('button', { type: 'button', class: 'link-btn notif-markall' }, 'Mark all as read');
        const list = h('ul', { class: 'notif-list' });
        const empty = h('p', { class: 'comment-empty', text: 'You are all caught up.' });
        const body = h('div', { class: 'sheet-body' }, markAll, list, empty);
        function paint() {
          markAll.hidden = !unreadCount();
          empty.hidden = notifications.length > 0;
          list.replaceChildren(...notifications.map((n) => {
            const who = people[n.who] || people.me;
            const unread = !readIds.includes(n.id);
            const row = h('li', { class: 'notif' + (unread ? ' unread' : '') },
              h('button', { type: 'button', class: 'notif-btn', onclick: () => {
                if (unread) { readIds.push(n.id); store.set('read', readIds); paintBell(); paint(); }
                runTarget(n.target);
              } },
                avatar(who, 'avatar-md'),
                h('div', { class: 'notif-main' },
                  h('p', { class: 'notif-text' }, h('strong', { text: who.name }), ' ' + n.text),
                  h('time', { class: 'notif-time', datetime: n.date, text: ago(new Date(n.date)) })),
                unread ? h('span', { class: 'notif-dot', 'aria-label': 'Unread' }) : null));
            return row;
          }));
        }
        markAll.addEventListener('click', () => {
          notifications.forEach((n) => { if (!readIds.includes(n.id)) readIds.push(n.id); });
          store.set('read', readIds); paintBell(); paint();
        });
        paint();
        const onNew = () => { if (!document.contains(body)) document.removeEventListener('notif:new', onNew); else paint(); };
        document.addEventListener('notif:new', onNew);
        const title = h('h2', { class: 'sheet-title', text: 'Notifications' });
        panel.append(h('div', { class: 'sheet-head' }, title), body);
      }
    });
  }

  /* ---------- my profile ---------- */
  /* ---------- post my own status ---------- */
  const composerColors = statusTexts.map((t) => t[1]).concat(['linear-gradient(135deg,#f12711,#f5af19)', 'linear-gradient(135deg,#232526,#414345)']);

  function resizeImage(file, max) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
      img.src = url;
    });
  }

  function openStatusComposer() {
    openSheet({
      label: 'Add status',
      className: 'composer-sheet',
      build(panel, api) {
        let mode = 'photo';
        let photo = null;          // data URL
        let color = composerColors[0];
        const tabPhoto = h('button', { type: 'button', class: 'tab active', role: 'tab' }, 'Photo');
        const tabText = h('button', { type: 'button', class: 'tab', role: 'tab' }, 'Text');
        const post = h('button', { type: 'button', class: 'btn btn-primary composer-post', disabled: true }, 'Post status');

        // photo pane
        const file = h('input', { type: 'file', accept: 'image/*', class: 'sr-only', id: 'status-file' });
        const pick = h('label', { class: 'btn btn-outline composer-pick', for: 'status-file' }, 'Choose a photo');
        const preview = h('img', { class: 'composer-preview', alt: 'Selected photo preview', hidden: true });
        const caption = h('input', { type: 'text', class: 'comment-input', placeholder: 'Add a caption (optional)', maxlength: '120', 'aria-label': 'Caption' });
        const photoPane = h('div', { class: 'composer-pane' }, pick, file, preview, caption);
        file.addEventListener('change', async () => {
          const f = file.files && file.files[0];
          if (!f) return;
          try {
            photo = await resizeImage(f, 1080);
            preview.src = photo; preview.hidden = false; pick.textContent = 'Choose a different photo';
          } catch (_) { photo = null; toast('That file could not be read as an image'); }
          refresh();
        });

        // text pane
        const box = h('textarea', { class: 'composer-text', maxlength: '140', placeholder: 'Type a status', 'aria-label': 'Status text', rows: '4' });
        const count = h('span', { class: 'composer-count', text: '0/140' });
        const swatches = h('div', { class: 'swatches', role: 'radiogroup', 'aria-label': 'Background' }, composerColors.map((c, i) => {
          const b = h('button', { type: 'button', class: 'swatch' + (i === 0 ? ' on' : ''), role: 'radio', 'aria-checked': String(i === 0), 'aria-label': 'Background ' + (i + 1), style: 'background:' + c });
          b.addEventListener('click', () => {
            color = c; box.style.background = c;
            swatches.querySelectorAll('.swatch').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); });
          });
          return b;
        }));
        box.style.background = color;
        const textPane = h('div', { class: 'composer-pane', hidden: true }, box, count, swatches);
        box.addEventListener('input', () => { count.textContent = box.value.length + '/140'; refresh(); });

        function refresh() { post.disabled = mode === 'photo' ? !photo : !box.value.trim(); }
        function setMode(m) {
          mode = m;
          tabPhoto.classList.toggle('active', m === 'photo'); tabText.classList.toggle('active', m === 'text');
          photoPane.hidden = m !== 'photo'; textPane.hidden = m !== 'text';
          refresh();
        }
        tabPhoto.addEventListener('click', () => setMode('photo'));
        tabText.addEventListener('click', () => setMode('text'));

        post.addEventListener('click', () => {
          const date = new Date().toISOString();
          const item = mode === 'photo'
            ? { type: 'image', src: photo, caption: caption.value.trim(), date }
            : { type: 'text', text: box.value.trim(), bg: color, date };
          statuses.me.push(item);
          if (!saveMine()) toast('Not enough storage to keep this on the device. It will disappear when you reload.');
          else toast('Status posted');
          document.dispatchEvent(new CustomEvent('status:posted'));
          document.dispatchEvent(new CustomEvent('status:mine'));
          api.close();
        });

        panel.append(
          h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Add status' })),
          h('div', { class: 'sheet-body' }, h('div', { class: 'search-tabs', role: 'tablist' }, tabPhoto, tabText), photoPane, textPane),
          h('div', { class: 'composer-foot' }, post));
      }
    });
  }

  function openMyProfile() {
    openSheet({
      label: 'My profile',
      className: 'profile-sheet',
      build(panel, api) {
        const body = h('div', { class: 'sheet-body profile-body' });
        const me = people.me;
        const unreadChats = () => (window.NeedApp.unreadChats ? window.NeedApp.unreadChats() : 0);
        const menuRow = (label, count, fn) => h('button', { type: 'button', class: 'menu-row', onclick: fn },
          h('span', { text: label }), count ? h('span', { class: 'menu-badge', text: String(count) }) : null, h('span', { class: 'menu-chev', 'aria-hidden': 'true', text: '›' }));
        function paint() {
          statuses.me = statuses.me.filter((x) => Date.now() - new Date(x.date).getTime() < MY_TTL);
          const likedPosts = Object.values(posts).filter((p) => liked[p.id]);
          const followed = Object.keys(follows).map((id) => people[id]).filter(Boolean);
          const mine = Object.values(posts).filter((p) => p.mine).sort((a, b) => b.date - a.date);
          const savedCount = Object.keys(saved).filter((id) => posts[id]).length;
          body.replaceChildren(
            statusRing(me),
            h('h2', { class: 'profile-name', text: me.name }),
            h('p', { class: 'profile-handle', text: '@' + me.handle }),
            h('p', { class: 'profile-bio' }, richText(me.bio || '')),
            window.NeedApp.profileExtras ? window.NeedApp.profileExtras(me) : null,
            h('ul', { class: 'profile-meta' },
              me.location ? h('li', { text: '📍 ' + me.location }) : null,
              h('li', { text: '📅 Joined ' + me.joined })),
            h('div', { class: 'profile-stats' },
              h('div', null, h('strong', { text: String(mine.length) }), h('span', { text: 'Posts' })),
              h('div', null, h('strong', { text: fmt(myFollowers.length) }), h('span', { text: 'Followers' })),
              h('div', null, h('strong', { text: String(followed.length) }), h('span', { text: 'Following' }))),
            h('div', { class: 'profile-actions two' },
              h('button', { type: 'button', class: 'btn btn-primary', onclick: openStatusComposer }, '+ Add status'),
              h('button', { type: 'button', class: 'btn btn-outline', onclick: () => window.NeedApp.openEditProfile && window.NeedApp.openEditProfile() }, 'Edit profile')),
            h('div', { class: 'menu-list' },
              ...(window.NeedApp.menuExtras || []).map((r) => menuRow(r.label, r.count ? r.count() : 0, r.fn)),
              menuRow('Messages', unreadChats(), () => window.NeedApp.openInbox && window.NeedApp.openInbox()),
              menuRow('Saved posts', savedCount, () => window.NeedApp.openSaved && window.NeedApp.openSaved()),
              menuRow('Settings', 0, () => window.NeedApp.openSettings && window.NeedApp.openSettings())),
            h('div', { class: 'profile-posts' },
              h('h3', { text: 'My status' }),
              statuses.me.length
                ? [h('div', { class: 'status-grid' }, statuses.me.map((it, i) => statusThumb(it, () => openStatus('me', i), 'View my status ' + (i + 1)))),
                  h('p', { class: 'status-note', text: 'Statuses disappear after 24 hours. Open one to delete it.' })]
                : h('p', { class: 'comment-empty', text: 'No status yet. Add a photo or a text update.' })),
            h('div', { class: 'profile-posts' },
              h('h3', { text: 'My posts' }),
              mine.length ? mine.map((p) => h('button', { type: 'button', class: 'profile-post', onclick: () => { closeAllSheets(); goToPost(p.id); } },
                h('span', { class: 'profile-post-title', text: postLabel(p) }),
                h('span', { class: 'profile-post-time', text: ago(p.date) + ' · ' + fmt(likeCount(p)) + ' likes · ' + p.comments.length + ' comments' })))
                : h('p', { class: 'comment-empty', text: 'You have not posted yet. Use the box at the top of the feed.' })),
            h('div', { class: 'profile-posts' },
              h('h3', { text: 'Posts you liked' }),
              likedPosts.length ? likedPosts.map((p) => h('button', { type: 'button', class: 'profile-post', onclick: () => { closeAllSheets(); goToPost(p.id); } },
                h('span', { class: 'profile-post-title', text: people[p.author].name + ': ' + postLabel(p) }),
                h('span', { class: 'profile-post-time', text: ago(p.date) })))
                : h('p', { class: 'comment-empty', text: 'Nothing yet. Tap like on a post.' })),
            h('div', { class: 'profile-posts' },
              h('h3', { text: 'People you follow' }),
              followed.length ? followed.map((p) => h('button', { type: 'button', class: 'profile-post follow-row', onclick: () => openProfile(p.id) },
                avatar(p), h('span', { class: 'profile-post-title', text: p.name })))
                : h('p', { class: 'comment-empty', text: 'Not following anyone yet.' })));
        }
        paint();
        const repaint = () => { if (!document.contains(body)) { ['status:mine', 'me:changed', 'saved:change', 'chats:changed', 'post:added', 'post:removed', 'follow:change', 'mood:changed', 'roll:changed'].forEach((t) => document.removeEventListener(t, repaint)); } else paint(); };
        ['status:mine', 'me:changed', 'saved:change', 'chats:changed', 'post:added', 'post:removed', 'follow:change', 'mood:changed', 'roll:changed'].forEach((t) => document.addEventListener(t, repaint));
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'My profile' })), body);
      }
    });
  }

  function bindNav(name, fn) {
    document.querySelectorAll('[data-nav="' + name + '"]').forEach((el) => {
      el.addEventListener('click', fn);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } });
    });
  }
  bindNav('notifications', openNotifications);
  bindNav('profile', openMyProfile);
  bindNav('home', () => {
    closeAllSheets();
    if (searchApi) searchApi.close();
    const feed = document.querySelector('.feed');
    if (feed) feed.scrollTo({ top: 0, behavior: 'smooth' });
  });

  document.querySelectorAll('[data-nav="search"]').forEach((el) => {
    el.addEventListener('click', openSearch);
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSearch(); } });
  });

  /* ---------- shared API for the other modules ---------- */
  function resetAll() {
    try { Object.keys(localStorage).filter((k) => k.indexOf('need.') === 0 && k !== 'need.theme').forEach((k) => localStorage.removeItem(k)); } catch (_) { /* ignore */ }
    try { sessionStorage.clear(); } catch (_) { /* ignore */ }
    location.reload();
  }
  function applyMeChange() {
    const me = people.me;
    store.setSafe('profile', { name: me.name, handle: me.handle, bio: me.bio, location: me.location, avatar: me.avatar });
    Object.values(posts).forEach((p) => {
      if (p.author !== 'me') return;
      const img = p.el.querySelector('.post_avatar'); if (img) img.src = me.avatar;
      const nm = p.el.querySelector('.post_name'); if (nm) nm.textContent = me.name;
      const hd = p.el.querySelector('.post_handle'); if (hd) hd.textContent = '@' + me.handle;
    });
    document.dispatchEvent(new CustomEvent('me:changed'));
  }

  window.NeedApp = {
    h, store, toast, fmt, ago, mins, svgIcon, ICON, avatar, richText,
    openSheet, openActionSheet, openReport, closeAllSheets,
    people, posts, statuses, follows, liked, saved, hidden, blocked, myComments, myFollowers, commentLikes,
    isBlocked, setBlocked, likeCount, followerCount, followingCount, postLabel,
    openProfile, openMyProfile, openComments, openStatus, openStatusComposer, openSearch, openNotifications,
    goToPost, addPost, removePost, persistMyPosts, applyVisibility, updateCounts, resizeImage,
    pushNotification, paintBell, applyMeChange, resetAll, trending, menuExtras: [], statusSeen,
    readIds, dynNotifs, deletedN, rebuildNotifs, unreadCount, seedNotifs, runTarget, closeSearch: () => { if (searchApi) searchApi.close(); },
    get notifications() { return notifications; }
  };
  document.dispatchEvent(new CustomEvent('needapp:ready'));
})();
