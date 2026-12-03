/* Notification center + settings, and search upgrades (groups, pages, filters, saved searches, trending). */
(() => {
  'use strict';
  const A = window.NeedApp; if (!A || !A.cm) return;
  const { h, store, toast, people, posts, ago, avatar } = A;
  const { push, back, modal, confirmBox, screen, closeAll } = A.cm;
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const note = (n, k) => n + ' ' + k + (n === 1 ? '' : 's');

  /* ================= NOTIFICATION PREFS ================= */
  const CATS = [['likes', 'Likes', '⚡'], ['replies', 'Replies & mentions', '💬'], ['follows', 'Follows & friends', '👤'], ['messages', 'Messages', '✉️'], ['groups', 'Groups & pages', '👥'], ['other', 'System & reminders', '✨']];
  const CAT_OF = { like: 'likes', comment: 'replies', follow: 'follows', friend: 'follows', message: 'messages', group: 'groups', page: 'groups', post: 'other', order: 'other', capsule: 'other', system: 'other' };
  const ICON = { like: '⚡', comment: '💬', follow: '👤', friend: '🤝', message: '✉️', post: '📝', group: '👥', page: '📄', order: '🛍️', capsule: '⏳', system: '✨' };
  const DEFAULT_PREFS = { types: { likes: true, replies: true, follows: true, messages: true, groups: true, other: true }, banners: true, pauseUntil: 0, quiet: { on: false, from: '22:00', to: '07:00' } };
  const prefs = () => { const p = store.get('notifPrefs', null) || {}; return { types: Object.assign({}, DEFAULT_PREFS.types, p.types || {}), banners: p.banners !== false, pauseUntil: p.pauseUntil || 0, quiet: Object.assign({}, DEFAULT_PREFS.quiet, p.quiet || {}) }; };
  const savePrefs = (p) => store.set('notifPrefs', p);
  const mins = (t) => { const [a, b] = String(t).split(':').map(Number); return (a || 0) * 60 + (b || 0); };
  function silent() {
    const p = prefs(); if (p.pauseUntil > Date.now()) return true;
    if (p.quiet.on) { const n = new Date(); const cur = n.getHours() * 60 + n.getMinutes(); const f = mins(p.quiet.from), t = mins(p.quiet.to); return f < t ? cur >= f && cur < t : cur >= f || cur < t; }
    return false;
  }
  const muted = () => store.get('notifMuted', []);

  /* filter incoming notifications by preference + mute list */
  const origPush = A.pushNotification;
  A.pushNotification = (n) => { const cat = CAT_OF[n.type] || 'other'; if (prefs().types[cat] === false) return; if (muted().includes(n.who)) return; origPush(n); };
  A.notify = (type, who, text, target, delay) => { const go = () => A.pushNotification({ type, who, text, target }); delay ? setTimeout(go, delay) : go(); };
  A.runTargetExtra = (kind, id) => { if (kind === 'group') { A.openGroup(id); return true; } if (kind === 'page') { A.openPage(id); return true; } return false; };

  /* in-app banner */
  let bannerEl = null, bannerT = 0;
  document.addEventListener('notif:new', (e) => {
    const n = e.detail; if (!n || !prefs().banners || silent() || document.hidden) return;
    const who = people[n.who] || people.me;
    bannerEl && bannerEl.remove(); clearTimeout(bannerT);
    bannerEl = h('button', { type: 'button', class: 'nc-banner', role: 'status', onclick: () => { bannerEl.remove(); openCenter(); } }, avatar(who, 'nc-banner-av'), h('span', { class: 'nc-banner-t' }, h('strong', { text: who.name }), ' ' + n.text), h('i', { text: ICON[n.type] || '🔔' }));
    document.body.append(bannerEl); requestAnimationFrame(() => bannerEl.classList.add('in'));
    bannerT = setTimeout(() => { if (bannerEl) { bannerEl.classList.remove('in'); const b = bannerEl; setTimeout(() => b.remove(), 300); } }, 4500);
  });

  /* ================= NOTIFICATION CENTER ================= */
  const FILTERS = [['all', 'All'], ['unread', 'Unread'], ['likes', 'Likes'], ['replies', 'Replies'], ['follows', 'Follows'], ['messages', 'Messages'], ['groups', 'Groups & pages'], ['other', 'Other']];
  const isUnread = (n) => !A.readIds.includes(n.id);
  const setRead = (ids, read) => { ids.forEach((id) => { const i = A.readIds.indexOf(id); if (read && i < 0) A.readIds.push(id); if (!read && i >= 0) A.readIds.splice(i, 1); }); store.set('read', A.readIds); A.paintBell(); };
  function dayLabel(d) { const t = new Date(); t.setHours(0, 0, 0, 0); const diff = Math.floor((t - new Date(new Date(d).setHours(0, 0, 0, 0))) / 86400000); return diff <= 0 ? 'Today' : diff === 1 ? 'Yesterday' : diff < 7 ? 'This week' : 'Earlier'; }
  function groupNotifs(list) {
    const out = []; const likeMap = {};
    list.forEach((n) => {
      if (n.type === 'like' && n.target) { const k = n.target.join(':'); if (likeMap[k]) { likeMap[k].ids.push(n.id); likeMap[k].whos.push(n.who); return; } const g = { n, ids: [n.id], whos: [n.who] }; likeMap[k] = g; out.push(g); } else out.push({ n, ids: [n.id], whos: [n.who] });
    });
    return out;
  }
  let lastDeleted = null;
  function deleteGroup(g, render) {
    const snap = []; g.ids.forEach((id) => { const di = A.dynNotifs.findIndex((x) => x.id === id); if (di >= 0) { snap.push({ dyn: A.dynNotifs.splice(di, 1)[0], at: di }); } else { A.deletedN.push(id); snap.push({ seed: id }); } });
    store.set('notifsDyn', A.dynNotifs); store.set('notifDeleted', A.deletedN); A.rebuildNotifs(); A.paintBell(); render(); undoBar('Notification deleted', () => { snap.forEach((s) => { if (s.dyn) A.dynNotifs.splice(s.at, 0, s.dyn); else A.deletedN.splice(A.deletedN.indexOf(s.seed), 1); }); store.set('notifsDyn', A.dynNotifs); store.set('notifDeleted', A.deletedN); A.rebuildNotifs(); A.paintBell(); render(); });
  }
  function undoBar(text, fn) {
    document.querySelectorAll('.nc-undo').forEach((e) => e.remove());
    const bar = h('div', { class: 'nc-undo', role: 'status' }, h('span', { text }), h('button', { type: 'button', onclick: () => { bar.remove(); fn(); } }, 'Undo')); document.body.append(bar); setTimeout(() => bar.remove(), 5000);
  }
  function go(n) { const t = n.target || []; if (t[0] === 'post') { closeAll(); setTimeout(() => A.goToPost(t[1]), 80); } else if (t[0] === 'search') { A.openSearch(); } else A.runTarget(t); }

  function openCenter() { closeSheetsSafe(); push(centerPage()); }
  function closeSheetsSafe() { try { A.closeAllSheets(); } catch (e) { /* ignore */ } }
  function centerPage() {
    let filter = 'all';
    const el = screen('Notifications', () => h('button', { type: 'button', class: 'cm-dots', 'aria-label': 'Notification settings', onclick: () => push(settingsPage()) }, '⚙'));
    const render = () => {
      const all = A.notifications.slice(); const unread = all.filter(isUnread);
      const match = (n) => filter === 'all' ? true : filter === 'unread' ? isUnread(n) : (CAT_OF[n.type] || 'other') === filter;
      const items = groupNotifs(all.filter(match));
      const countFor = (k) => k === 'all' ? all.length : k === 'unread' ? unread.length : all.filter((n) => (CAT_OF[n.type] || 'other') === k && isUnread(n)).length;
      const chips = h('div', { class: 'nc-chips', role: 'tablist' }, ...FILTERS.map(([k, l]) => { const c = countFor(k); return h('button', { type: 'button', role: 'tab', 'aria-selected': String(k === filter), class: 'nc-chip' + (k === filter ? ' on' : ''), onclick: () => { filter = k; render(); } }, l, c && k !== 'all' ? h('i', { text: String(c) }) : null); }));
      const tools = h('div', { class: 'nc-tools' }, h('button', { type: 'button', class: 'btn btn-small cm-ghost', disabled: !unread.length, onclick: () => { setRead(all.map((n) => n.id), true); toast('All caught up'); render(); } }, '✓ Mark all read'), h('button', { type: 'button', class: 'btn btn-small cm-ghost', disabled: !all.length, onclick: () => confirmBox('Clear all notifications?', 'This removes every notification from the list.', 'Clear all', () => { const snapDyn = A.dynNotifs.slice(); const snapDel = A.deletedN.slice(); A.dynNotifs.length = 0; A.seedNotifs.forEach((n) => { if (!A.deletedN.includes(n.id)) A.deletedN.push(n.id); }); store.set('notifsDyn', A.dynNotifs); store.set('notifDeleted', A.deletedN); A.rebuildNotifs(); A.paintBell(); render(); undoBar('All notifications cleared', () => { A.dynNotifs.push(...snapDyn); A.deletedN.length = 0; A.deletedN.push(...snapDel); store.set('notifsDyn', A.dynNotifs); store.set('notifDeleted', A.deletedN); A.rebuildNotifs(); A.paintBell(); render(); }); }) }, '🗑 Clear all'));
      const body = h('div');
      if (silent()) body.append(h('div', { class: 'nc-paused' }, '🔕 Notifications are paused or in quiet hours. New items still arrive here, without banners.'));
      if (!items.length) body.append(h('div', { class: 'cm-locked' }, h('span', { text: filter === 'unread' ? '🎉' : '🔔' }), h('strong', { text: filter === 'unread' ? 'You’re all caught up' : 'Nothing here yet' }), h('p', { class: 'cm-sub', text: filter === 'all' ? 'Likes, replies and follows will show up here.' : 'No notifications in this filter.' })));
      let lastDay = '';
      items.forEach((g) => {
        const n = g.n; const day = dayLabel(n.date); if (day !== lastDay) { body.append(h('h3', { class: 'cm-h', text: day })); lastDay = day; }
        const un = g.ids.some((id) => !A.readIds.includes(id)); const who = people[n.who] || people.me;
        const uniq = [...new Set(g.whos)]; const names = uniq.slice(0, 2).map((id) => (people[id] || people.me).name);
        const title = g.ids.length > 1 ? h('p', { class: 'nc-text' }, h('strong', { text: names.join(', ') }), uniq.length > 2 ? ' and ' + (uniq.length - 2) + ' others' : (uniq.length === 2 ? '' : ''), ' liked your post') : h('p', { class: 'nc-text' }, h('strong', { text: who.name }), ' ' + n.text);
        const actions = [];
        if (n.type === 'follow' || n.type === 'friend') { const on = !!A.follows[n.who]; actions.push(h('button', { type: 'button', class: 'btn btn-small ' + (on ? 'cm-ghost' : 'btn-primary'), onclick: (e) => { e.stopPropagation(); if (A.follows[n.who]) delete A.follows[n.who]; else A.follows[n.who] = true; store.set('follows', A.follows); document.dispatchEvent(new CustomEvent('follow:change', { detail: { id: n.who } })); render(); } }, on ? 'Following' : 'Follow back')); }
        if (n.type === 'comment' && n.target && n.target[0] === 'comments') actions.push(h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: (e) => { e.stopPropagation(); setRead(g.ids, true); A.openComments(n.target[1]); render(); } }, 'Reply'));
        const row = h('div', { class: 'nc-row' + (un ? ' unread' : '') },
          h('button', { type: 'button', class: 'nc-main', onclick: () => { setRead(g.ids, true); render(); go(n); } },
            h('span', { class: 'nc-av' }, avatar(who, 'nc-avatar'), h('i', { class: 'nc-type', text: ICON[n.type] || '🔔' })),
            h('span', { class: 'nc-body' }, title, h('time', { class: 'nc-time', datetime: n.date, text: ago(new Date(n.date)) }), actions.length ? h('span', { class: 'nc-actions' }, ...actions) : null)),
          un ? h('span', { class: 'notif-dot', 'aria-label': 'Unread' }) : null,
          h('button', { type: 'button', class: 'nc-more', 'aria-label': 'Options', onclick: () => modal('Notification', [], [
            { label: un ? 'Mark as read' : 'Mark as unread', fn: () => { setRead(g.ids, un); render(); } },
            { label: 'Delete', fn: () => deleteGroup(g, render) },
            ...(n.who !== 'me' ? [{ label: 'Mute ' + who.name, fn: () => { const m = muted(); if (!m.includes(n.who)) m.push(n.who); store.set('notifMuted', m); A.rebuildNotifs(); A.paintBell(); toast('Muted ' + who.name); render(); } }] : []),
            { label: 'Turn off ' + (CATS.find((c) => c[0] === (CAT_OF[n.type] || 'other')) || [0, 'these'])[1].toLowerCase(), fn: () => { const p = prefs(); p.types[CAT_OF[n.type] || 'other'] = false; savePrefs(p); toast('Turned off'); } },
            { label: 'Close' }]) }, '⋯'));
        body.append(row);
      });
      el.body.replaceChildren(h('div', { class: 'nc-top' }, chips, tools), h('div', { class: 'cm-pad nc-list' }, body));
    };
    const onNew = () => { if (!document.contains(el)) document.removeEventListener('notif:new', onNew); else render(); };
    document.addEventListener('notif:new', onNew);
    el.render = render; render(); return el;
  }

  /* ---- settings ---- */
  function settingsPage() {
    const el = screen('Notification settings');
    const render = () => {
      const p = prefs();
      const sw = (label, desc, get, set) => { const b = h('button', { type: 'button', role: 'switch', class: 'cm-switch' }, h('i')); const paint = () => { b.classList.toggle('on', !!get()); b.setAttribute('aria-checked', String(!!get())); }; b.addEventListener('click', () => { set(!get()); paint(); }); paint(); return h('div', { class: 'pf-sw' }, h('div', { class: 'cm-info' }, h('strong', { text: label }), desc ? h('span', { class: 'cm-sub', text: desc }) : null), b); };
      const paused = p.pauseUntil > Date.now();
      const seg = h('div', { class: 'cm-seg' }, ...[['Off', 0], ['1 hour', 1], ['8 hours', 8], ['24 hours', 24]].map(([l, hrs]) => { const on = hrs === 0 ? !paused : paused && Math.round((p.pauseUntil - Date.now()) / 3600000) <= hrs && Math.round((p.pauseUntil - Date.now()) / 3600000) > (hrs === 1 ? 0 : hrs === 8 ? 1 : 8); return h('button', { type: 'button', class: on ? 'on' : '', onclick: () => { const q = prefs(); q.pauseUntil = hrs ? Date.now() + hrs * 3600000 : 0; savePrefs(q); toast(hrs ? 'Paused for ' + l : 'Notifications resumed'); render(); } }, l); }));
      const mutedList = muted();
      el.body.replaceChildren(h('div', { class: 'cm-pad' },
        h('h3', { class: 'cm-h', text: 'What you get' }), ...CATS.map(([k, l, ic]) => sw(ic + ' ' + l, null, () => prefs().types[k] !== false, (v) => { const q = prefs(); q.types[k] = v; savePrefs(q); })),
        h('h3', { class: 'cm-h', text: 'Pause notifications' }), seg, paused ? h('p', { class: 'cm-sub cm-note', text: 'Paused until ' + new Date(p.pauseUntil).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' }) }) : null,
        h('h3', { class: 'cm-h', text: 'Quiet hours' }),
        sw('Quiet hours', 'No banners during these hours. Items still arrive in the list.', () => prefs().quiet.on, (v) => { const q = prefs(); q.quiet.on = v; savePrefs(q); render(); }),
        p.quiet.on ? h('div', { class: 'nc-quiet' }, ...[['from', 'From'], ['to', 'To']].map(([k, l]) => h('label', {}, h('span', { text: l }), h('input', { type: 'time', class: 'text-input', value: p.quiet[k], onchange: (e) => { const q = prefs(); q.quiet[k] = e.target.value || q.quiet[k]; savePrefs(q); } })))) : null,
        h('h3', { class: 'cm-h', text: 'In-app' }), sw('Show banners', 'A small banner slides in when something new arrives.', () => prefs().banners, (v) => { const q = prefs(); q.banners = v; savePrefs(q); }),
        h('h3', { class: 'cm-h', text: 'Muted people (' + mutedList.length + ')' }),
        ...(mutedList.length ? mutedList.map((id) => { const w = people[id] || people.me; return h('div', { class: 'cm-row' }, avatar(w, 'cm-av'), h('span', { class: 'cm-info' }, h('strong', { text: w.name }), h('span', { class: 'cm-sub', text: '@' + w.handle })), h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => { store.set('notifMuted', muted().filter((x) => x !== id)); A.rebuildNotifs(); A.paintBell(); render(); } }, 'Unmute')); }) : [h('p', { class: 'cm-empty', text: 'No one muted.' })]),
        h('div', { class: 'cm-btnrow cm-top' }, h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => { A.notify('system', 'a-ai', 'This is a test notification. Banners and settings are working 🎉', ['search']); toast('Test sent'); } }, '🔔 Send test notification'))));
    };
    el.render = render; render(); return el;
  }
  A.openNotificationCenter = openCenter;

  /* ================= SEARCH UPGRADES ================= */
  const fs = { sort: 'top', photos: false, video: false, following: false };
  A.searchFilter = (r) => {
    if (fs.photos) r.posts = r.posts.filter((x) => x.item.images && x.item.images.length);
    if (fs.video) r.posts = r.posts.filter((x) => x.item.video);
    if (fs.following) { r.posts = r.posts.filter((x) => A.follows[x.item.author]); r.people = r.people.filter((x) => A.follows[x.item.id]); }
    if (fs.sort === 'latest') r.posts.sort((a, b) => b.item.date - a.item.date);
  };
  const saved = () => store.get('savedSearches', []);
  A.searchFilterBar = (rerender, query) => {
    const q = (query || '').trim(); const isSaved = saved().some((s) => s.toLowerCase() === q.toLowerCase());
    const chip = (label, on, fn) => h('button', { type: 'button', class: 'sx-chip' + (on ? ' on' : ''), 'aria-pressed': String(on), onclick: () => { fn(); rerender(); } }, label);
    return h('div', { class: 'sx-bar' },
      chip(fs.sort === 'top' ? '↕ Top' : '↕ Latest', false, () => { fs.sort = fs.sort === 'top' ? 'latest' : 'top'; }),
      chip('🖼 Photos', fs.photos, () => { fs.photos = !fs.photos; }), chip('🎬 Video', fs.video, () => { fs.video = !fs.video; }), chip('👤 Following', fs.following, () => { fs.following = !fs.following; }),
      h('button', { type: 'button', class: 'sx-chip sx-save' + (isSaved ? ' on' : ''), 'aria-pressed': String(isSaved), onclick: () => { let l = saved(); if (isSaved) l = l.filter((s) => s.toLowerCase() !== q.toLowerCase()); else l.unshift(q); store.set('savedSearches', l.slice(0, 10)); toast(isSaved ? 'Search removed' : 'Search saved'); rerender(); } }, isSaved ? '★ Saved' : '☆ Save search'));
  };
  const scoreMatch = (tokens, fields) => { let s = 0; for (const t of tokens) { let hit = 0; fields.forEach(([txt, w]) => { if (norm(txt).includes(t)) hit = Math.max(hit, w); }); if (!hit) return 0; s += hit; } return s; };
  const markText = (text, tokens) => { const out = document.createDocumentFragment(); const low = norm(text); let pos = 0; const ranges = []; tokens.forEach((t) => { let i = -1; while ((i = low.indexOf(t, i + 1)) !== -1) ranges.push([i, i + t.length]); }); ranges.sort((a, b) => a[0] - b[0]); ranges.forEach(([a, b]) => { if (a < pos) return; out.append(text.slice(pos, a), h('mark', { text: text.slice(a, b) })); pos = b; }); out.append(text.slice(pos)); return out; };
  const db = () => store.get('cm', null) || { groups: [], pages: [], gRole: {}, pRole: {} };
  const openFromSearch = (fn) => { A.closeSearch(); setTimeout(fn, 280); };
  A.searchExtras = (query, tokens) => {
    const d = db(); const out = [];
    const grows = d.groups.map((g) => ({ g, s: scoreMatch(tokens, [[g.name, 5], [g.about, 1]]) })).filter((x) => x.s).sort((a, b) => b.s - a.s).map(({ g }) => h('div', { class: 'result', role: 'button', tabindex: '0', onclick: () => openFromSearch(() => A.openGroup(g.id)) },
      h('span', { class: 'sx-mini', style: 'background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')', text: g.emoji }), h('div', { class: 'result-main' }, h('div', { class: 'result-title' }, markText(g.name, tokens)), h('div', { class: 'result-sub', text: (g.priv ? '🔒 Private' : '🌍 Public') + ' · ' + note(g.members, 'member') + (d.gRole[g.id] ? ' · ✓ Joined' : '') }), h('div', { class: 'result-snippet' }, markText(g.about || '', tokens)))));
    const prows = d.pages.map((g) => ({ g, s: scoreMatch(tokens, [[g.name, 5], [g.cat, 2], [g.about, 1]]) })).filter((x) => x.s).sort((a, b) => b.s - a.s).map(({ g }) => h('div', { class: 'result', role: 'button', tabindex: '0', onclick: () => openFromSearch(() => A.openPage(g.id)) },
      h('span', { class: 'sx-mini', style: 'background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')', text: g.emoji }), h('div', { class: 'result-main' }, h('div', { class: 'result-title' }, markText(g.name, tokens), g.verified ? h('span', { class: 'cm-tick', text: '✓' }) : null), h('div', { class: 'result-sub', text: g.cat + ' · ' + g.likes.toLocaleString() + ' followers' + (d.pRole[g.id] ? ' · ✓ Following' : '') }), h('div', { class: 'result-snippet' }, markText(g.about || '', tokens)))));
    if (grows.length || fs.following === false) out.push({ key: 'groups', label: 'Groups', title: 'Groups', rows: grows });
    out.push({ key: 'pages', label: 'Pages', title: 'Pages', rows: prows });
    return out.filter((e) => e.rows.length || true);
  };
  function trendingCounts() {
    const c = {}; Object.values(posts).forEach((p) => { if (p.el && p.el.hidden) return; (p.text.match(/#[\p{L}\p{N}_]+/gu) || []).forEach((t) => { const k = t.toLowerCase(); c[k] = (c[k] || 0) + 1; }); });
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }
  A.searchEmptyExtras = (setQuery) => {
    const out = []; const sv = saved();
    if (sv.length) out.push(h('section', { class: 'search-section' }, h('div', { class: 'search-section-head' }, h('h3', { text: '★ Saved searches' })), h('div', { class: 'chips' }, ...sv.map((q) => h('span', { class: 'sx-saved' }, h('button', { type: 'button', class: 'chip', onclick: () => setQuery(q) }, q), h('button', { type: 'button', class: 'sx-x', 'aria-label': 'Remove ' + q, onclick: () => { store.set('savedSearches', saved().filter((s) => s !== q)); setQuery(''); } }, '×'))))));
    const tr = trendingCounts();
    if (tr.length) out.push(h('section', { class: 'search-section' }, h('div', { class: 'search-section-head' }, h('h3', { text: '🔥 Trending now' })), ...tr.map(([t, n], i) => h('button', { type: 'button', class: 'sx-trend', onclick: () => setQuery(t) }, h('b', { text: String(i + 1) }), h('span', {}, h('strong', { text: t }), h('em', { text: note(n, 'post') })), h('i', { text: '›' })))));
    const d = db(); const ex = d.groups.filter((g) => !d.gRole[g.id]).slice(0, 2).map((g) => ({ k: 'g', g })).concat(d.pages.filter((g) => !d.pRole[g.id]).slice(0, 2).map((g) => ({ k: 'p', g })));
    if (ex.length) out.push(h('section', { class: 'search-section' }, h('div', { class: 'search-section-head' }, h('h3', { text: 'Explore groups & pages' })), ...ex.map(({ k, g }) => h('div', { class: 'result', role: 'button', tabindex: '0', onclick: () => openFromSearch(() => (k === 'g' ? A.openGroup(g.id) : A.openPage(g.id))) }, h('span', { class: 'sx-mini', style: 'background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')', text: g.emoji }), h('div', { class: 'result-main' }, h('div', { class: 'result-title', text: g.name }), h('div', { class: 'result-sub', text: k === 'g' ? 'Group · ' + note(g.members, 'member') : g.cat + ' · ' + g.likes.toLocaleString() + ' followers' }))))));
    return out;
  };
})();
