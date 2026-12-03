/* Personal profile page: full-screen page opened from the profile sheet. View, edit, privacy, share, visitor preview. */
(() => {
  'use strict';
  const A = window.NeedApp; if (!A || !A.cm) return;
  const { h, store, toast, people, posts, ago, avatar, fmt } = A;
  const { push, back, modal, confirmBox, screen, closeAll } = A.cm;
  const me = people.me;
  const COVERS = [['#0ea5e9', '#6366f1'], ['#f43f5e', '#f59e0b'], ['#10b981', '#14b8a6'], ['#8b5cf6', '#ec4899'], ['#f59e0b', '#ef4444'], ['#111827', '#4b5563']];
  const INTERESTS = ['Tech', 'Music', 'Football', 'Fashion', 'Food', 'Movies', 'Gaming', 'Art', 'Business', 'Travel', 'Fitness', 'Books', 'Comedy', 'Faith', 'Politics', 'Photography'];
  const DEFAULTS = { cover: { type: 'grad', i: 0 }, website: '', pronouns: '', birthday: '', interests: [], links: [], pinned: null, prefs: { private: false, online: true, msg: 'everyone', showLikes: true, showFollowing: true, showActivity: true, showBirthday: false } };
  const load = () => { const d = store.get('profilePage', null) || {}; return Object.assign({}, DEFAULTS, d, { prefs: Object.assign({}, DEFAULTS.prefs, d.prefs || {}) }); };
  let pp = load();
  const save = () => { store.set('profilePage', pp); document.dispatchEvent(new CustomEvent('profilepage:changed')); };
  const hash = (s) => String(s).split('').reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 3);
  const note = (n, k) => n + ' ' + k + (n === 1 ? '' : 's');
  const empty = (t) => h('p', { class: 'cm-empty', text: t });
  const myPosts = () => Object.values(posts).filter((p) => p.mine).sort((a, b) => b.date - a.date);
  const hasPhoto = () => !!me.avatar && !/NEED_symbol/.test(me.avatar);
  const fixUrl = (u) => { u = (u || '').trim(); if (!u) return ''; if (!/^https?:\/\//i.test(u)) u = 'https://' + u; return u; };
  const urlOk = (u) => { try { const x = new URL(u); return /\./.test(x.hostname); } catch (e) { return false; } };
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } };
  const handleOk = (u) => /^[a-z0-9_]{3,20}$/.test(u);
  const taken = (u) => Object.values(people).some((x) => x.handle === u && x.id !== 'me');

  function coverStyle(c) { c = c || pp.cover; return c.type === 'img' ? 'background:url(' + JSON.stringify(c.src).slice(1, -1) + ') center/cover' : 'background:linear-gradient(135deg,' + COVERS[c.i % COVERS.length][0] + ',' + COVERS[c.i % COVERS.length][1] + ')'; }
  function completeness() {
    const items = [['Add a profile photo', hasPhoto()], ['Write a bio', !!(me.bio || '').trim()], ['Add your location', !!(me.location || '').trim()], ['Choose a cover', pp.cover.type === 'img' || pp.cover.i !== 0], ['Add a website or link', !!pp.website || pp.links.length > 0], ['Pick 3 interests', pp.interests.length >= 3]];
    const done = items.filter((i) => i[1]).length; return { items, done, pct: Math.round(done / items.length * 100) };
  }
  const pickFile = (cb) => { document.querySelectorAll('.pf-file').forEach((x) => x.remove()); const inp = h('input', { type: 'file', accept: 'image/*', class: 'pf-file', tabindex: '-1', 'aria-hidden': 'true', style: 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0' }); inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; setTimeout(() => inp.remove(), 3000); if (f) cb(f); }); document.body.append(inp); inp.click(); };
  const setCover = async (f) => { const s = await resize(f, 1000); if (!s) return; try { pp.cover = { type: 'img', src: s }; save(); refresh(); toast('Cover photo updated'); } catch (_) { toast('Photo is too large to save'); } };
  const resize = (f, max) => A.resizeImage(f, max).catch(() => { toast('That file could not be read as an image'); return null; });
  function sw(label, desc, get, set) {
    const b = h('button', { type: 'button', role: 'switch', class: 'cm-switch' }, h('i'));
    const paint = () => { b.setAttribute('aria-checked', String(!!get())); b.classList.toggle('on', !!get()); };
    b.addEventListener('click', () => { set(!get()); paint(); }); paint();
    return h('div', { class: 'pf-sw' }, h('div', { class: 'cm-info' }, h('strong', { text: label }), h('span', { class: 'cm-sub', text: desc })), b);
  }

  /* ================= MAIN PAGE ================= */
  function openMyPage(opts) {
    closeSheets(); pp = load(); push(mainPage(opts && opts.visitor));
  }
  function closeSheets() { try { A.closeAllSheets(); } catch (e) { /* ignore */ } }
  function mainPage(visitor) {
    let tab = 'Posts';
    const el = screen(visitor ? 'Visitor view' : 'My profile', () => visitor ? null : h('button', { type: 'button', class: 'cm-dots', 'aria-label': 'More', onclick: menu }, '⋯'));
    function menu() {
      modal('Profile', [], [
        { label: '✏️ Edit profile', fn: () => push(editPage()) },
        { label: '🔒 Privacy & visibility', fn: () => push(privacyPage()) },
        { label: '👁 View as a visitor', fn: () => push(mainPage(true)) },
        { label: '🔗 Share profile', fn: shareModal },
        { label: '⬇ Download my profile data', fn: exportData },
        { label: 'Close' }]);
    }
    function render() {
      pp = load(); const pr = pp.prefs; const c = completeness();
      const mine = myPosts(); const followers = A.myFollowers.length; const following = Object.keys(A.follows).length;
      const info = A.rollInfo ? A.rollInfo() : null;
      const locked = visitor && pr.private;
      const names = ['Posts', 'Media'].concat(!visitor || pr.showLikes ? ['Likes'] : []).concat(!visitor ? ['Saved'] : []).concat(['About']).concat(!visitor || pr.showActivity ? ['Activity'] : []);
      if (!names.includes(tab)) tab = 'Posts';
      const header = h('div', { class: 'pf-head' },
        h('div', { class: 'pf-cover', style: coverStyle() }, !visitor ? h('div', { class: 'pf-camrow' }, h('button', { type: 'button', class: 'pf-cam pf-cam-main', 'aria-label': pp.cover.type === 'img' ? 'Change cover photo' : 'Add cover photo', onclick: () => pickFile(setCover) }, '📷 ', pp.cover.type === 'img' ? 'Edit cover' : 'Add cover photo'), h('button', { type: 'button', class: 'pf-cam pf-cam-opt', 'aria-label': 'Cover options', onclick: coverModal }, '🎨')) : null),
        h('div', { class: 'pf-id' },
          h('button', { type: 'button', class: 'pf-avatar', 'aria-label': visitor ? 'Profile photo' : 'Change profile photo', onclick: () => { if (!visitor) pickFile(async (f) => { const s = await resize(f, 256); if (s) { me.avatar = s; A.applyMeChange(); save(); render(); toast('Photo updated'); } }); } }, avatar(me, 'pf-av'), !visitor ? h('i', { class: 'pf-av-cam', text: '＋' }) : null),
          h('div', { class: 'pf-actions' },
            visitor ? [h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: () => toast('Visitors would see Follow here') }, pr.private ? 'Request' : 'Follow'), pr.msg !== 'nobody' ? h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => toast('Visitors would see Message here') }, '✉️ Message') : null]
              : [h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: () => push(editPage()) }, 'Edit profile'), h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: shareModal }, '🔗 Share')])),
        h('div', { class: 'pf-info' },
          h('h3', {}, me.name, pr.private ? h('span', { class: 'pf-lock', title: 'Private account', text: '🔒' }) : null),
          h('p', { class: 'cm-sub', text: '@' + me.handle + (pp.pronouns ? ' · ' + pp.pronouns : '') }),
          me.bio ? h('p', { class: 'pf-bio' }, A.richText(me.bio)) : (!visitor ? h('button', { type: 'button', class: 'pf-add', onclick: () => push(editPage()) }, '＋ Add a bio') : null),
          h('ul', { class: 'pf-meta' }, me.location ? h('li', { text: '📍 ' + me.location }) : null, pp.website ? h('li', {}, '🔗 ', h('a', { href: fixUrl(pp.website), target: '_blank', rel: 'noopener noreferrer', text: host(fixUrl(pp.website)) })) : null, h('li', { text: '📅 Joined ' + me.joined }), pp.birthday && (!visitor || pr.showBirthday) ? h('li', { text: '🎂 ' + new Date(pp.birthday + 'T00:00').toLocaleDateString('en', { month: 'long', day: 'numeric' }) }) : null),
          pp.interests.length ? h('div', { class: 'pf-tags' }, ...pp.interests.map((t) => h('span', { text: t }))) : null,
          pp.links.length ? h('div', { class: 'pf-links' }, ...pp.links.map((l) => h('a', { href: fixUrl(l.url), target: '_blank', rel: 'noopener noreferrer', text: l.label || host(fixUrl(l.url)) }))) : null,
          info && !locked ? h('div', { class: 'pf-badges' }, h('span', { text: '⭐ Level ' + info.level.n + ' · ' + info.level.name }), h('span', { text: '🔥 ' + info.streak + '-day streak' }), h('span', { text: '🏅 ' + info.badges + '/' + info.badgeTotal + ' badges' })) : null),
        h('div', { class: 'cm-stats' }, ...[[String(mine.length), 'Posts'], [fmt(followers), 'Followers'], [pr.showFollowing || !visitor ? String(following) : '–', 'Following']].map(([a, b]) => h('div', {}, h('strong', { text: a }), h('span', { text: b })))));
      const banner = visitor ? h('div', { class: 'pf-banner' }, h('span', { text: '👁 You are previewing how visitors see your profile.' }), h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: back }, 'Exit')) : null;
      const meter = !visitor && c.pct < 100 ? h('div', { class: 'pf-meter' }, h('div', { class: 'pf-meter-top' }, h('strong', { text: 'Profile ' + c.pct + '% complete' }), h('span', { class: 'cm-sub', text: c.done + '/' + c.items.length })), h('div', { class: 'pf-bar' }, h('i', { style: 'width:' + c.pct + '%' })),
        h('button', { type: 'button', class: 'pf-next', onclick: () => push(editPage()) }, '→ ' + c.items.find((i) => !i[1])[0])) : null;
      const content = locked && tab !== 'About' ? h('div', { class: 'cm-locked' }, h('span', { text: '🔒' }), h('strong', { text: 'This account is private' }), h('p', { class: 'cm-sub', text: 'Visitors must request to follow to see posts.' })) : tabBody(tab, visitor, render);
      el.body.replaceChildren(...[banner, header, meter, h('div', { class: 'cm-tabs', role: 'tablist' }, ...names.map((n) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(n === tab), class: n === tab ? 'on' : '', onclick: () => { tab = n; render(); } }, n))), h('div', { class: 'cm-pad' }, content)].filter(Boolean));
    }
    el.render = render; render(); return el;
  }

  function postRow(p, visitor, rerender, extra) {
    const pinned = pp.pinned === p.id;
    const open = () => { closeAll(); setTimeout(() => A.goToPost(p.id), 80); };
    const row = h('div', { class: 'pf-post' + (pinned ? ' pinned' : '') },
      h('button', { type: 'button', class: 'pf-post-main', onclick: open },
        p.images && p.images[0] ? h('img', { class: 'pf-thumb', src: p.images[0], alt: '', loading: 'lazy' }) : h('span', { class: 'pf-thumb pf-thumb-t', text: p.video ? '🎬' : p.audio ? '🎙️' : '“”' }),
        h('span', { class: 'cm-info' }, h('strong', { text: (extra ? A.people[p.author].name + ': ' : '') + A.postLabel(p) }), h('span', { class: 'cm-sub', text: (pinned ? '📌 Pinned · ' : '') + ago(p.date) + ' · ' + fmt(A.likeCount(p)) + ' ⚡ · ' + p.comments.length + ' 💬' }))),
      !visitor && p.mine ? h('button', { type: 'button', class: 'cm-dots', 'aria-label': 'Post options', onclick: () => modal('Post', [], [
        { label: pinned ? 'Unpin from profile' : '📌 Pin to profile', fn: () => { pp.pinned = pinned ? null : p.id; save(); toast(pinned ? 'Unpinned' : 'Pinned to your profile'); rerender(); } },
        { label: 'Open post', fn: open },
        { label: 'Delete post', fn: () => confirmBox('Delete post?', 'This can’t be undone.', 'Delete', () => { A.removePost(p.id); if (pp.pinned === p.id) { pp.pinned = null; save(); } toast('Post deleted'); rerender(); }) },
        { label: 'Close' }]) }, '⋯') : null);
    return row;
  }
  function tabBody(tab, visitor, rerender) {
    const wrap = h('div'); const mine = myPosts();
    if (tab === 'Posts') {
      const list = mine.slice().sort((a, b) => (pp.pinned === b.id) - (pp.pinned === a.id));
      if (!visitor) wrap.append(h('button', { type: 'button', class: 'cm-create', onclick: () => { closeAll(); setTimeout(() => { const b = document.querySelector('.composer-open, .composer-bar, [data-compose]'); b && b.click(); }, 120); } }, '＋ Write a post'));
      if (!list.length) wrap.append(empty(visitor ? 'No posts yet.' : 'You haven’t posted yet. Tap “Write a post” to start.'));
      list.forEach((p) => wrap.append(postRow(p, visitor, rerender)));
    } else if (tab === 'Media') {
      const items = []; mine.forEach((p) => (p.images || []).forEach((src) => items.push({ src, p })));
      if (!items.length) wrap.append(empty('Photos from your posts appear here.'));
      wrap.append(h('div', { class: 'pf-grid' }, ...items.map(({ src, p }) => h('button', { type: 'button', class: 'pf-cell', 'aria-label': 'Open post', onclick: () => { closeAll(); setTimeout(() => A.goToPost(p.id), 80); } }, h('img', { src, alt: '', loading: 'lazy' })))));
    } else if (tab === 'Likes') {
      const l = Object.values(posts).filter((p) => A.liked[p.id]);
      if (!l.length) wrap.append(empty('Posts you like show up here.')); l.forEach((p) => wrap.append(postRow(p, true, rerender, true)));
    } else if (tab === 'Saved') {
      const l = Object.keys(A.saved).map((id) => posts[id]).filter(Boolean);
      wrap.append(h('p', { class: 'cm-sub cm-note', text: 'Only you can see saved posts.' }));
      if (!l.length) wrap.append(empty('Nothing saved yet. Tap the bookmark on a post.')); l.forEach((p) => wrap.append(postRow(p, true, rerender, true)));
    } else if (tab === 'About') {
      const kv = (a, b) => b ? h('div', { class: 'cm-kv' }, h('span', { text: a }), h('b', { text: b })) : null;
      wrap.append(...[h('h3', { class: 'cm-h', text: 'Details' }), me.bio ? h('p', { class: 'cm-about', text: me.bio }) : empty('No bio yet.'),
        kv('Username', '@' + me.handle), kv('Pronouns', pp.pronouns), kv('Location', me.location), kv('Website', pp.website && host(fixUrl(pp.website))), kv('Joined', me.joined),
        kv('Account', pp.prefs.private ? 'Private 🔒' : 'Public 🌍'), kv('Interests', pp.interests.join(', '))].filter(Boolean));
      if (!visitor) wrap.append(h('div', { class: 'cm-btnrow cm-top' }, h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => push(editPage()) }, '✏️ Edit'), h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => push(privacyPage()) }, '🔒 Privacy')));
    } else {
      const hv = hash(me.handle); const bars = [0, 1, 2, 3, 4, 5, 6].map((i) => 20 + ((hv >> i) & 7) * 9 + (i === 6 ? 20 : 0));
      const db = store.get('cm', null) || { groups: [], pages: [], gRole: {}, pRole: {} };
      const myG = db.groups.filter((g) => ['admin', 'mod', 'member'].includes(db.gRole[g.id])); const myP = db.pages.filter((g) => db.pRole[g.id]);
      const likesGiven = Object.keys(A.liked).length; const received = mine.reduce((s, p) => s + A.likeCount(p), 0);
      wrap.append(h('h3', { class: 'cm-h', text: 'Last 7 days' }), h('div', { class: 'cm-insights' }, h('div', { class: 'cm-bars' }, ...bars.map((v) => h('i', { style: 'height:' + Math.min(100, v) + '%' }))), h('span', { class: 'cm-sub', text: 'Profile visits per day' })),
        h('div', { class: 'cm-stats' }, ...[[String(40 + hv % 160), 'Visits'], [fmt(received), 'Likes received'], [String(likesGiven), 'Likes given']].map(([a, b]) => h('div', {}, h('strong', { text: a }), h('span', { text: b })))),
        h('h3', { class: 'cm-h', text: 'Your communities' }),
        ...(myG.length || myP.length ? [...myG.map((g) => h('div', { class: 'cm-row' }, h('span', { class: 'cm-mini', style: 'background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')', text: g.emoji }), h('span', { class: 'cm-info' }, h('strong', { text: g.name }), h('span', { class: 'cm-sub', text: 'Group · ' + db.gRole[g.id] })))),
          ...myP.map((g) => h('div', { class: 'cm-row' }, h('span', { class: 'cm-mini', style: 'background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')', text: g.emoji }), h('span', { class: 'cm-info' }, h('strong', { text: g.name }), h('span', { class: 'cm-sub', text: 'Page · ' + (db.pRole[g.id] === 'owner' ? 'owner' : 'following') }))))] : [empty('Join groups or follow pages to see them here.')]));
    }
    return wrap;
  }

  /* ---- cover / share / export ---- */
  function coverModal() {
    const sw = h('div', { class: 'cm-chips' }, ...COVERS.map((c, i) => h('button', { type: 'button', class: 'cm-sw' + (pp.cover.type === 'grad' && pp.cover.i === i ? ' on' : ''), 'aria-label': 'Cover ' + (i + 1), style: 'background:linear-gradient(135deg,' + c[0] + ',' + c[1] + ')', onclick: () => { pp.cover = { type: 'grad', i }; save(); m.remove(); refresh(); } })));
    const m = modal('Cover', [sw], [{ label: '🖼 Upload image', fn: () => pickFile(setCover) }, { label: 'Close' }]);
  }
  const refresh = () => { A.cm.stack.forEach((e) => e.render && e.render()); };
  function shareModal() {
    const url = 'https://need.app/@' + me.handle; const cv = h('canvas', { width: '168', height: '168', class: 'pf-qr', 'aria-label': 'Profile code' });
    const g = cv.getContext('2d'); const n = 21, s = 8; g.fillStyle = '#fff'; g.fillRect(0, 0, 168, 168); g.fillStyle = '#111';
    let seed = hash(me.handle); const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const finder = (x, y) => { g.fillRect(x * s, y * s, 7 * s, 7 * s); g.fillStyle = '#fff'; g.fillRect((x + 1) * s, (y + 1) * s, 5 * s, 5 * s); g.fillStyle = '#111'; g.fillRect((x + 2) * s, (y + 2) * s, 3 * s, 3 * s); };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const inF = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9); if (!inF && rnd() > 0.52) g.fillRect(x * s, y * s, s, s); }
    [[0, 0], [n - 7, 0], [0, n - 7]].forEach(([x, y]) => { g.fillStyle = '#fff'; g.fillRect((x - (x ? 1 : 0)) * s, (y - (y ? 1 : 0)) * s, 8 * s, 8 * s); g.fillStyle = '#111'; finder(x, y); });
    modal('Share profile', [h('div', { class: 'pf-share' }, cv, h('strong', { text: me.name }), h('span', { class: 'cm-sub', text: url }))], [
      { label: 'Copy link', primary: true, fn: () => { try { navigator.clipboard && navigator.clipboard.writeText(url); } catch (e) { /* ignore */ } toast('Profile link copied'); } },
      ...(navigator.share ? [{ label: 'Share…', fn: () => navigator.share({ title: me.name, url }).catch(() => {}) }] : []), { label: 'Close' }]);
  }
  function exportData() {
    const data = { exported: new Date().toISOString(), profile: { name: me.name, handle: me.handle, bio: me.bio, location: me.location, joined: me.joined }, page: pp, posts: myPosts().map((p) => ({ id: p.id, text: p.text, title: p.title, date: p.date, images: (p.images || []).length })), followers: A.myFollowers.length, following: Object.keys(A.follows).length };
    try { const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })), download: 'my-profile-' + me.handle + '.json' }); document.body.append(a); a.click(); a.remove(); toast('Profile data downloaded'); } catch (e) { toast('Could not export data'); }
  }

  /* ================= EDIT ================= */
  function editPage() {
    const draft = { avatar: me.avatar, cover: JSON.parse(JSON.stringify(pp.cover)), interests: pp.interests.slice(), links: pp.links.map((l) => Object.assign({}, l)) };
    let dirty = false; const mark = () => { dirty = true; };
    const el = screen('Edit profile');
    el.guard = () => (dirty ? confirmBox('Discard changes?', 'Your edits haven’t been saved.', 'Discard', back) : back());
    const inp = (v, o) => { const i = h('input', Object.assign({ type: 'text', class: 'text-input', value: v }, o)); i.addEventListener('input', mark); return i; };
    const f = (label, input, hint) => { const err = h('p', { class: 'cm-err', hidden: true }); const w = h('label', { class: 'cm-field' }, h('span', { text: label }), input, hint ? h('span', { class: 'cm-sub', text: hint }) : null, err); w.err = (m) => { err.hidden = !m; err.textContent = m || ''; input.classList.toggle('invalid', !!m); }; return w; };
    const name = inp(me.name, { maxlength: '40' }); const user = inp(me.handle, { maxlength: '20', autocapitalize: 'off', spellcheck: 'false' });
    const bio = h('textarea', { class: 'text-input', rows: '3', maxlength: '160' }); bio.value = me.bio || ''; const cnt = h('span', { class: 'cm-sub', text: bio.value.length + '/160' }); bio.addEventListener('input', () => { cnt.textContent = bio.value.length + '/160'; mark(); });
    const loc = inp(me.location || '', { maxlength: '40' }); const web = inp(pp.website, { maxlength: '80', placeholder: 'yourwebsite.com', inputmode: 'url' }); const pron = inp(pp.pronouns, { maxlength: '20', placeholder: 'e.g. she/her, he/him, they/them' });
    const bday = inp(pp.birthday, { type: 'date', max: new Date().toISOString().slice(0, 10) });
    const fName = f('Name', name), fUser = f('Username', user, 'Letters, numbers and underscores.'), fWeb = f('Website', web);
    const av = h('img', { class: 'pf-edit-av', src: draft.avatar, alt: 'Profile photo' }); const covPrev = h('div', { class: 'pf-cover pf-cover-s', style: coverStyle(draft.cover) });
    const chips = h('div', { class: 'cm-chips pf-int' }); const links = h('div'); const swatches = h('div', { class: 'cm-chips' });
    const paintC = () => { covPrev.setAttribute('style', coverStyle(draft.cover)); swatches.replaceChildren(...COVERS.map((c, i) => h('button', { type: 'button', class: 'cm-sw' + (draft.cover.type === 'grad' && draft.cover.i === i ? ' on' : ''), 'aria-label': 'Cover ' + (i + 1), style: 'background:linear-gradient(135deg,' + c[0] + ',' + c[1] + ')', onclick: () => { draft.cover = { type: 'grad', i }; mark(); paintC(); } }))); };
    const paintI = () => chips.replaceChildren(...INTERESTS.map((t) => h('button', { type: 'button', class: 'pf-chip' + (draft.interests.includes(t) ? ' on' : ''), 'aria-pressed': String(draft.interests.includes(t)), onclick: () => { const k = draft.interests.indexOf(t); if (k >= 0) draft.interests.splice(k, 1); else if (draft.interests.length >= 8) return toast('Pick up to 8 interests'); else draft.interests.push(t); mark(); paintI(); } }, t)));
    const paintL = () => links.replaceChildren(...draft.links.map((l, i) => h('div', { class: 'pf-linkrow' }, ((a) => { a.addEventListener('input', () => { l.label = a.value; mark(); }); return a; })(h('input', { class: 'text-input', placeholder: 'Label', maxlength: '20', value: l.label })), ((b) => { b.addEventListener('input', () => { l.url = b.value; mark(); }); return b; })(h('input', { class: 'text-input', placeholder: 'https://', maxlength: '120', value: l.url, inputmode: 'url' })), h('button', { type: 'button', class: 'cm-dots', 'aria-label': 'Remove link', onclick: () => { draft.links.splice(i, 1); mark(); paintL(); } }, '✕'))),
      draft.links.length < 4 ? h('button', { type: 'button', class: 'cm-create', onclick: () => { draft.links.push({ label: '', url: '' }); mark(); paintL(); } }, '＋ Add link') : null);
    paintC(); paintI(); paintL();
    const saveBtn = h('button', { type: 'button', class: 'btn btn-primary cm-wide' }, 'Save changes');
    saveBtn.addEventListener('click', () => {
      const nm = name.value.trim(); const un = user.value.trim().toLowerCase(); const w = fixUrl(web.value);
      fName.err(nm ? '' : 'Name cannot be empty.'); const ue = !handleOk(un) ? 'Use 3 to 20 letters, numbers or underscores.' : taken(un) ? 'That username is taken.' : ''; fUser.err(ue);
      const we = w && !urlOk(w) ? 'Enter a valid website.' : ''; fWeb.err(we);
      const badLink = draft.links.find((l) => l.url.trim() && !urlOk(fixUrl(l.url)));
      if (!nm || ue || we) return; if (badLink) return toast('One of your links isn’t a valid URL');
      me.name = nm; me.handle = un; me.bio = bio.value.trim(); me.location = loc.value.trim(); me.avatar = draft.avatar;
      const acc = store.get('account', null); if (acc) { acc.name = nm; acc.username = un; store.set('account', acc); }
      pp.website = w; pp.pronouns = pron.value.trim(); pp.birthday = bday.value; pp.cover = draft.cover; pp.interests = draft.interests; pp.links = draft.links.filter((l) => l.url.trim()).map((l) => ({ label: l.label.trim(), url: fixUrl(l.url) }));
      A.applyMeChange(); save(); dirty = false; toast('Profile saved'); back();
    });
    el.body.append(h('div', { class: 'cm-pad' },
      covPrev, h('div', { class: 'cm-btnrow' }, h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => pickFile(async (file) => { const s = await resize(file, 900); if (s) { draft.cover = { type: 'img', src: s }; mark(); paintC(); } }) }, '🖼 Upload cover')), swatches,
      h('div', { class: 'pf-edit-avwrap' }, av, h('div', { class: 'cm-btnrow' }, h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => pickFile(async (file) => { const s = await resize(file, 256); if (s) { draft.avatar = s; av.src = s; mark(); } }) }, 'Change photo'), h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => { draft.avatar = 'assets/NEED_symbol.png'; av.src = draft.avatar; mark(); } }, 'Remove'))),
      fName, fUser, f('Bio', bio), cnt, f('Location', loc), fWeb, f('Pronouns', pron), f('Birthday', bday), h('h3', { class: 'cm-h', text: 'Interests' }), chips, h('h3', { class: 'cm-h', text: 'Links' }), links, saveBtn));
    return el;
  }

  /* ================= PRIVACY ================= */
  function privacyPage() {
    const el = screen('Privacy & visibility');
    const render = () => {
      pp = load(); const pr = pp.prefs; const set = (k) => (v) => { pp.prefs[k] = v; save(); toast('Saved'); if (k === 'private') refresh(); };
      const seg = h('div', { class: 'cm-seg' }, ...[['everyone', 'Everyone'], ['followers', 'Followers'], ['nobody', 'No one']].map(([v, l]) => h('button', { type: 'button', class: pr.msg === v ? 'on' : '', onclick: () => { pp.prefs.msg = v; save(); toast('Saved'); render(); } }, l)));
      el.body.replaceChildren(h('div', { class: 'cm-pad' },
        h('h3', { class: 'cm-h', text: 'Account' }), sw('Private account', 'Only approved followers can see your posts.', () => pr.private, set('private')),
        h('h3', { class: 'cm-h', text: 'Who can message you' }), seg,
        h('h3', { class: 'cm-h', text: 'Profile visibility' }),
        sw('Show online status', 'Let people see the green dot when you are active.', () => pr.online, set('online')),
        sw('Show posts you liked', 'Visitors can open your Likes tab.', () => pr.showLikes, set('showLikes')),
        sw('Show who you follow', 'Display your Following count to visitors.', () => pr.showFollowing, set('showFollowing')),
        sw('Show activity', 'Visitors can open your Activity tab.', () => pr.showActivity, set('showActivity')),
        sw('Show birthday', 'Display your birthday on About.', () => pr.showBirthday, set('showBirthday')),
        h('div', { class: 'cm-btnrow cm-top' }, h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: () => push(mainPage(true)) }, '👁 View as a visitor'), h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: exportData }, '⬇ Download my data')),
        h('h3', { class: 'cm-h', text: 'Danger zone' }),
        h('button', { type: 'button', class: 'btn btn-small cm-ghost cm-danger-t', onclick: () => confirmBox('Reset profile page?', 'Cover, links, interests, pinned post and privacy choices go back to defaults. Your name, photo and posts are kept.', 'Reset', () => { pp = JSON.parse(JSON.stringify(DEFAULTS)); save(); toast('Profile page reset'); refresh(); render(); }) }, 'Reset profile page')));
    };
    el.render = render; render(); return el;
  }

  /* ---- wire up ---- */
  A.openMyPage = openMyPage; A.profilePage = { get: () => pp, prefs: () => load().prefs };
  A.menuExtras.unshift({ label: '🪪 My profile page', fn: () => openMyPage() });
  document.addEventListener('profilepage:changed', () => { /* hook for other modules */ });
})();
