/* Community: dedicated full-screen pages for Groups and Pages, with complete workflows. */
(() => {
  'use strict';
  const A = window.NeedApp; if (!A) return;
  const { h, store, toast, people, ago, avatar } = A;
  const hash = (s) => String(s).split('').reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 5);
  const others = () => Object.values(people).filter((p) => p.id !== 'me');
  const P = (id) => people[id] || people.me;
  const note = (n, k) => n + ' ' + k + (n === 1 ? '' : 's');
  const fmtN = (n) => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'K' : String(n);
  const money = (n) => '₦' + Number(n).toLocaleString('en-NG');
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const ago2 = (ms) => new Date(Date.now() - ms).toISOString();
  const H = 3600000;
  const award = (n, t, k) => { try { A.award && A.award(n, t, k); } catch (e) { /* ignore */ } };

  /* ---------- data ---------- */
  const GP = ['Anyone going to the meetup this weekend? Drop a 🙋 below.', 'Quick question: what tools are you all using for design handoff?', 'Shared a resource list in the files tab. Hope it helps!', 'Small win today: first paying customer 🎉', 'Reminder: be kind, stay on topic, no spam.'];
  const PP = ['Behind the scenes of this week’s build. Thank you for the feedback! 🙏', 'Big announcement coming Friday. Follow the page so you don’t miss it.', 'We read every comment. Keep them coming.'];
  const seedGroups = () => [
    { id: 'g1', name: 'Lagos Builders', emoji: '🏗️', c1: '#0ea5e9', c2: '#6366f1', members: 12400, priv: false, about: 'Founders, engineers and makers building from Lagos. Share wins, ask for help.', rules: '1. Be respectful.\n2. No spam or self-promo outside the weekly thread.\n3. Help before you ask.' },
    { id: 'g2', name: 'Naija Creators Hub', emoji: '🎬', c1: '#f43f5e', c2: '#f59e0b', members: 8730, priv: false, about: 'Video, music, photo and writing. Collabs welcome.', rules: '1. Credit creators.\n2. Feedback must be constructive.' },
    { id: 'g3', name: 'Need Support Circle', emoji: '💚', c1: '#10b981', c2: '#14b8a6', members: 2150, priv: true, about: 'A kind space to talk, vent and cheer each other on.', rules: '1. What is shared here stays here.\n2. No judgement.' },
    { id: 'g4', name: 'Campus Connect', emoji: '🎓', c1: '#8b5cf6', c2: '#ec4899', members: 5320, priv: false, about: 'Students across Nigerian campuses sharing notes, events and gigs.', rules: '1. Students only.\n2. No exam malpractice.' },
    { id: 'g5', name: 'Fuel & Economy Talk', emoji: '⛽', c1: '#f59e0b', c2: '#ef4444', members: 3980, priv: false, about: 'Civil discussion about prices, policy and daily life.', rules: '1. Argue ideas, not people.\n2. Source your claims.' }
  ];
  const seedPages = () => [
    { id: 'p1', name: 'NEED For Softwares', cat: 'Software company', emoji: '🧩', c1: '#111827', c2: '#4b5563', likes: 48200, verified: true, about: 'Building tools that put people first. Home of Need AI and Helectric Hender.', site: 'needforsoftwares.com' },
    { id: 'p2', name: 'Helectric Hender', cat: 'Social app', emoji: '⚡', c1: '#e11d48', c2: '#f97316', likes: 31900, verified: true, about: 'The social MMO RPG. Roll, rise and rule.', site: 'helectric.app' },
    { id: 'p3', name: 'Mama Put Kitchen', cat: 'Restaurant', emoji: '🍲', c1: '#f59e0b', c2: '#dc2626', likes: 6120, verified: false, about: 'Home-style Nigerian food, delivered hot.', site: '' },
    { id: 'p4', name: 'Lagos Tech Weekly', cat: 'News & media', emoji: '📰', c1: '#2563eb', c2: '#06b6d4', likes: 15470, verified: false, about: 'The week in Nigerian tech, every Friday.', site: 'lagostechweekly.ng' }
  ];
  function fillGroup(g) {
    const ppl = others(); const hv = hash(g.id);
    g.posts = g.posts || [0, 1, 2].map((i) => ({ id: uid('gp'), who: ppl[(hv + i * 2) % ppl.length].id, text: GP[(hv + i) % GP.length], date: ago2((i + 1) * 3.2 * H), likes: [], comments: [], pinned: i === 0 }));
    g.events = g.events || [{ id: uid('ev'), title: 'Community meetup', date: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 16), place: 'Online · Need Rooms', going: [ppl[hv % ppl.length].id], by: ppl[hv % ppl.length].id }];
    g.files = g.files || [{ id: uid('f'), name: 'Group-guidelines.pdf', size: '184 KB', by: ppl[hv % ppl.length].id, date: ago2(40 * H) }, { id: uid('f'), name: 'Resources.xlsx', size: '56 KB', by: ppl[(hv + 1) % ppl.length].id, date: ago2(90 * H) }];
    g.memberList = g.memberList || ppl.slice(0, 10).map((p, i) => ({ id: p.id, role: i === 0 ? 'admin' : i === 1 ? 'mod' : 'member' }));
    g.requests = g.requests || (g.id === 'g1' ? [ppl[6 % ppl.length].id, ppl[7 % ppl.length].id] : []);
    g.reports = g.reports || (g.id === 'g1' ? [{ id: uid('r'), post: g.posts[1] && g.posts[1].id, why: 'Spam or off-topic', by: ppl[3 % ppl.length].id }] : []);
    return g;
  }
  function fillPage(g) {
    const ppl = others(); const hv = hash(g.id);
    g.posts = g.posts || [0, 1].map((i) => ({ id: uid('pp'), text: PP[(hv + i) % PP.length], date: ago2((i + 1) * 5 * H), likes: [], comments: [] }));
    g.products = g.products || (g.id === 'p3' ? [['Jollof rice & chicken', 3500, '🍛'], ['Pepper soup', 2800, '🍲'], ['Suya platter', 4200, '🍢']] : g.id === 'p1' ? [['Need AI Pro (monthly)', 2500, '✨'], ['Helectric hoodie', 18000, '🧥']] : []).map(([name, price, emoji]) => ({ id: uid('pr'), name, price, emoji }));
    g.reviews = g.reviews || [0, 1].map((i) => ({ id: uid('rv'), who: ppl[(hv + i * 3) % ppl.length].id, stars: 5 - i, text: ['Excellent, highly recommend.', 'Good experience overall, will follow for more.'][i], date: ago2((i + 2) * 30 * H) }));
    g.views = g.views || [40, 62, 48, 80, 70, 95, 88];
    return g;
  }
  let db = store.get('cm', null);
  if (!db) db = { groups: seedGroups(), pages: seedPages(), gRole: { g1: 'admin', g3: 'member' }, pRole: { p1: 'follow' } };
  db.groups.forEach(fillGroup); db.pages.forEach(fillPage);
  const save = () => store.set('cm', db);
  save();
  const G = (id) => db.groups.find((x) => x.id === id);
  const PG = (id) => db.pages.find((x) => x.id === id);
  const gRole = (id) => db.gRole[id];
  const isMember = (id) => ['admin', 'mod', 'member'].includes(gRole(id));
  const canMod = (id) => ['admin', 'mod'].includes(gRole(id));
  const mCount = (g) => g.members + (isMember(g.id) ? 1 : 0);
  const pFollowers = (g) => g.likes + (db.pRole[g.id] === 'follow' ? 1 : 0);

  /* ---------- screen stack ---------- */
  const stack = [];
  function push(el) { stack.push(el); document.body.append(el); try { history.pushState({ cm: stack.length }, ''); } catch (e) { /* ignore */ } requestAnimationFrame(() => el.classList.add('in')); }
  function back() { if (!stack.length) return; try { history.back(); } catch (e) { stack.pop().remove(); } }
  let skipPop = false;
  window.addEventListener('popstate', () => { if (skipPop) { skipPop = false; return; } const el = stack.pop(); if (el) { el.remove(); if (el._onclose) el._onclose(); const top = stack[stack.length - 1]; if (top && top.render) { try { top.render(); } catch (e) { /* ignore */ } } } });
  function swap(el) { const top = stack[stack.length - 1]; if (top) top.remove(); stack[stack.length - 1] = el; document.body.append(el); el.classList.add('in'); }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && stack.length && !document.querySelector('.sheet-backdrop,.cm-modal')) back(); });
  function modal(title, bodyNodes, actions) {
    const m = h('div', { class: 'cm-modal' }, h('div', { class: 'cm-dialog' }, h('strong', { text: title }), ...bodyNodes,
      h('div', { class: 'cm-actions' }, ...actions.map((a) => h('button', { type: 'button', class: 'btn btn-small ' + (a.primary ? 'btn-primary' : 'cm-ghost') + (a.danger ? ' cm-danger' : ''), onclick: () => { m.remove(); a.fn && a.fn(); } }, a.label)))));
    m.addEventListener('click', (e) => { if (e.target === m) m.remove(); });
    document.body.append(m); return m;
  }
  const confirmBox = (title, msg, label, fn) => modal(title, [h('p', { class: 'cm-sub', text: msg })], [{ label: 'Cancel' }, { label, primary: true, danger: true, fn }]);
  function screen(title, buildBar) {
    const body = h('div', { class: 'cm-body' });
    const el = h('div', { class: 'cm-screen', role: 'dialog', 'aria-label': title },
      h('header', { class: 'cm-bar' }, h('button', { type: 'button', class: 'cm-back', 'aria-label': 'Back', onclick: () => (el.guard ? el.guard() : back()) }, '←'), h('h2', { class: 'cm-title', text: title }), buildBar ? buildBar() : null), body);
    el.body = body; return el;
  }
  const cover = (g, big) => h('div', { class: 'cm-cover' + (big ? ' big' : ''), style: 'background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')' }, h('span', { text: g.emoji }));
  const mini = (g) => h('span', { class: 'cm-mini', style: 'background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')', text: g.emoji });
  const tick = () => h('span', { class: 'cm-tick', title: 'Verified', text: '✓' });
  const empty = (t) => h('p', { class: 'cm-empty', text: t });
  const field = (label, input) => h('label', { class: 'cm-field' }, h('span', { text: label }), input);
  const EMOJI = ['🏗️', '🎬', '💚', '🎓', '⛽', '🎮', '📚', '🍲', '⚡', '🎵', '⚽', '🌍'];
  const COLORS = [['#0ea5e9', '#6366f1'], ['#f43f5e', '#f59e0b'], ['#10b981', '#14b8a6'], ['#8b5cf6', '#ec4899'], ['#f59e0b', '#ef4444'], ['#111827', '#4b5563']];

  /* ---------- shared post + composer ---------- */
  function composer(placeholder, who, onPost) {
    const ta = h('textarea', { class: 'cm-ta', rows: '2', maxlength: '500', placeholder, 'aria-label': placeholder });
    const btn = h('button', { type: 'button', class: 'btn btn-small btn-primary', disabled: true }, 'Post');
    ta.addEventListener('input', () => { btn.disabled = !ta.value.trim(); ta.rows = ta.value.length > 60 ? 4 : 2; });
    btn.addEventListener('click', () => { const t = ta.value.trim(); if (!t) return; onPost(t); });
    return h('div', { class: 'cm-compose' }, who ? avatar(who, 'cm-av') : null, h('div', { class: 'cm-compose-main' }, ta, h('div', { class: 'cm-compose-row' }, h('span', { class: 'cm-sub', text: 'Visible to ' + (who ? 'members' : 'everyone') }), btn)));
  }
  const openC = new Set();
  function postCard(ent, post, o) {
    const who = o.page ? null : P(post.who);
    const liked = post.likes.includes('me');
    const card = h('article', { class: 'cm-post' + (post.pinned ? ' pinned' : '') });
    const cm = h('div', { class: 'cm-comments', hidden: !openC.has(post.id) });
    const paintC = () => {
      const inp = h('input', { class: 'text-input cm-cin', placeholder: 'Write a comment…', maxlength: '300' });
      const go = h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: () => { const t = inp.value.trim(); if (!t) return; post.comments.push({ who: 'me', text: t, date: new Date().toISOString() }); save(); openC.add(post.id); o.rerender(); } }, 'Send');
      cm.replaceChildren(...post.comments.map((c) => h('div', { class: 'cm-cmt' }, avatar(P(c.who), 'cm-av sm'), h('div', {}, h('strong', { text: P(c.who).name }), h('span', { class: 'cm-sub', text: ' ' + ago(new Date(c.date)) }), h('p', { text: c.text })))), h('div', { class: 'cm-cin-row' }, inp, go));
    };
    const menu = [];
    if (o.canPin) menu.push([post.pinned ? 'Unpin post' : 'Pin to top', () => { post.pinned = !post.pinned; save(); o.rerender(); }]);
    if (o.canDelete(post)) menu.push(['Delete post', () => confirmBox('Delete post?', 'This can’t be undone.', 'Delete', () => { o.del(post); })]);
    if (o.report && post.who !== 'me') menu.push(['Report post', () => modal('Report post', [h('p', { class: 'cm-sub', text: 'Admins will review it.' })], [{ label: 'Spam', fn: () => o.report(post, 'Spam or off-topic') }, { label: 'Abuse', fn: () => o.report(post, 'Harassment or abuse') }, { label: 'Cancel' }])]);
    card.append(
      h('div', { class: 'cm-post-top' }, o.page ? mini(ent) : avatar(who, 'cm-av'),
        h('div', { class: 'cm-post-who' }, h('strong', {}, o.page ? ent.name : who.name, o.page && ent.verified ? tick() : null), h('span', { class: 'cm-sub', text: ago(new Date(post.date)) + (post.pinned ? ' · 📌 Pinned' : '') })),
        menu.length ? h('button', { type: 'button', class: 'cm-dots', 'aria-label': 'Post options', onclick: () => modal('Post options', [], [...menu.map(([label, fn]) => ({ label, fn })), { label: 'Close' }]) }, '⋯') : null),
      h('p', { class: 'cm-post-text', text: post.text }),
      h('div', { class: 'cm-post-act' },
        h('button', { type: 'button', class: 'cm-act' + (liked ? ' on' : ''), onclick: () => { liked ? post.likes.splice(post.likes.indexOf('me'), 1) : post.likes.push('me'); save(); o.rerender(); } }, (liked ? '♥ ' : '♡ ') + (post.likes.length + (hash(post.id) % 14))),
        h('button', { type: 'button', class: 'cm-act', onclick: () => { cm.hidden = !cm.hidden; cm.hidden ? openC.delete(post.id) : openC.add(post.id); if (!cm.hidden) paintC(); } }, '💬 ' + post.comments.length),
        h('button', { type: 'button', class: 'cm-act', onclick: () => toast('Link copied') }, '↗ Share')),
      cm);
    if (!cm.hidden) paintC();
    return card;
  }
  const tabs = (names, cur, set) => h('div', { class: 'cm-tabs', role: 'tablist' }, ...names.map((n) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(n === cur), class: n === cur ? 'on' : '', onclick: () => set(n) }, n)));

  /* ================= GROUPS ================= */
  function groupsHome() {
    const el = screen('Groups'); let q = '';
    const render = () => {
      const match = (g) => g.name.toLowerCase().includes(q.toLowerCase());
      const mine = db.groups.filter((g) => gRole(g.id) && match(g)); const more = db.groups.filter((g) => !gRole(g.id) && match(g));
      const row = (g) => h('div', { class: 'cm-row' }, h('button', { type: 'button', class: 'cm-row-main', onclick: () => openGroup(g.id) }, mini(g), h('span', { class: 'cm-info' }, h('strong', { text: g.name }), h('span', { class: 'cm-sub', text: (g.priv ? '🔒 Private' : '🌍 Public') + ' · ' + note(mCount(g), 'member') }))),
        gRole(g.id) === 'pending' ? h('span', { class: 'cm-pill', text: 'Requested' }) : gRole(g.id) ? h('span', { class: 'cm-pill', text: gRole(g.id) === 'admin' ? 'Admin' : gRole(g.id) === 'mod' ? 'Mod' : 'Joined' }) : h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: () => { joinGroup(g); render(); } }, g.priv ? 'Request' : 'Join'));
      const search = h('input', { type: 'search', class: 'text-input', placeholder: 'Search groups', 'aria-label': 'Search groups', value: q });
      search.addEventListener('input', () => { q = search.value; const pos = search.selectionStart; render(); const s2 = el.body.querySelector('input'); s2.focus(); s2.setSelectionRange(pos, pos); });
      el.body.replaceChildren(h('div', { class: 'cm-pad' }, search, h('button', { type: 'button', class: 'cm-create', onclick: () => push(groupForm()) }, '＋ Create a group'),
        h('h3', { class: 'cm-h', text: 'Your groups' }), ...(mine.length ? mine.map(row) : [empty('You haven’t joined any groups yet.')]),
        h('h3', { class: 'cm-h', text: 'Discover' }), ...(more.length ? more.map(row) : [empty('Nothing else to discover.')])));
    };
    el._onclose = () => {}; render(); el.render = render; return el;
  }
  function joinGroup(g) {
    const adminId = (g.memberList.find((m) => m.role === 'admin' && m.id !== 'me') || g.memberList[0] || { id: others()[0].id }).id;
    if (g.priv) {
      db.gRole[g.id] = 'pending'; toast('Request sent to admins');
      setTimeout(() => { if (db.gRole[g.id] === 'pending') { db.gRole[g.id] = 'member'; g.memberList.push({ id: 'me', role: 'member' }); save(); A.notify && A.notify('group', adminId, 'approved your request to join ' + g.name, ['group', g.id]); document.dispatchEvent(new CustomEvent('community:changed')); const t = stack[stack.length - 1]; if (t && t.render) t.render(); } }, 9000);
    } else { db.gRole[g.id] = 'member'; g.memberList.push({ id: 'me', role: 'member' }); toast('Joined ' + g.name); award(3, 'Joined a group', 'group'); A.notify && A.notify('group', adminId, 'welcomed you to ' + g.name + ' 👋', ['group', g.id], 5000); }
    save(); document.dispatchEvent(new CustomEvent('community:changed'));
  }
  function leaveGroup(g) {
    delete db.gRole[g.id]; g.memberList = g.memberList.filter((m) => m.id !== 'me'); save(); toast('You left ' + g.name); document.dispatchEvent(new CustomEvent('community:changed'));
  }
  function groupForm(edit) {
    const g = edit || { name: '', about: '', priv: false, emoji: EMOJI[0], c1: COLORS[0][0], c2: COLORS[0][1], rules: '' };
    const st = { emoji: g.emoji, ci: Math.max(0, COLORS.findIndex((c) => c[0] === g.c1)) };
    const el = screen(edit ? 'Edit group' : 'Create group');
    const name = h('input', { class: 'text-input', maxlength: '40', placeholder: 'Group name', value: g.name });
    const about = h('textarea', { class: 'cm-ta', rows: '3', maxlength: '300', placeholder: 'What is this group about?' }); about.value = g.about;
    const rules = h('textarea', { class: 'cm-ta', rows: '3', maxlength: '400', placeholder: 'Group rules (optional)' }); rules.value = g.rules;
    let priv = g.priv; const err = h('p', { class: 'cm-err', hidden: true });
    const prev = h('div'); const emo = h('div', { class: 'cm-chips' }); const col = h('div', { class: 'cm-chips' }); const pv = h('div', { class: 'cm-seg' });
    const paint = () => {
      prev.replaceChildren(cover({ emoji: st.emoji, c1: COLORS[st.ci][0], c2: COLORS[st.ci][1] }, true));
      emo.replaceChildren(...EMOJI.map((e) => h('button', { type: 'button', class: 'cm-chip' + (e === st.emoji ? ' on' : ''), 'aria-label': 'Icon ' + e, onclick: () => { st.emoji = e; paint(); } }, e)));
      col.replaceChildren(...COLORS.map((c, i) => h('button', { type: 'button', class: 'cm-sw' + (i === st.ci ? ' on' : ''), 'aria-label': 'Colour ' + (i + 1), style: 'background:linear-gradient(135deg,' + c[0] + ',' + c[1] + ')', onclick: () => { st.ci = i; paint(); } })));
      pv.replaceChildren(h('button', { type: 'button', class: !priv ? 'on' : '', onclick: () => { priv = false; paint(); } }, '🌍 Public'), h('button', { type: 'button', class: priv ? 'on' : '', onclick: () => { priv = true; paint(); } }, '🔒 Private'));
    };
    paint();
    const save1 = h('button', { type: 'button', class: 'btn btn-primary cm-wide' }, edit ? 'Save changes' : 'Create group');
    save1.addEventListener('click', () => {
      const n = name.value.trim(); if (n.length < 3) { err.hidden = false; err.textContent = 'Give your group a name (3+ characters).'; name.focus(); return; }
      const vals = { name: n, about: about.value.trim() || 'A new group.', rules: rules.value.trim(), priv, emoji: st.emoji, c1: COLORS[st.ci][0], c2: COLORS[st.ci][1] };
      if (edit) { Object.assign(edit, vals); save(); toast('Group updated'); back(); document.dispatchEvent(new CustomEvent('community:changed')); return; }
      const ng = fillGroup(Object.assign({ id: uid('g'), members: 0 }, vals, { posts: [], events: [], files: [], memberList: [{ id: 'me', role: 'admin' }], requests: priv ? [others()[2].id, others()[4].id] : [], reports: [] }));
      db.groups.unshift(ng); db.gRole[ng.id] = 'admin'; save(); toast('Group created'); award(15, 'Group created', 'group-create');
      document.dispatchEvent(new CustomEvent('community:changed')); swap(groupPage(ng.id));
    });
    el.body.append(h('div', { class: 'cm-pad' }, prev, field('Name', name), field('About', about), field('Icon', emo), field('Colour', col), field('Privacy', pv), h('p', { class: 'cm-sub', text: priv ? 'Only members can see posts. People must request to join.' : 'Anyone can find the group and see posts.' }), field('Rules', rules), err, save1));
    return el;
  }
  function openGroup(id) { if (!G(id)) return toast('Group not found'); push(groupPage(id)); }
  function groupPage(id) {
    let tab = 'Posts'; let q = '';
    const el = screen(G(id).name, () => h('button', { type: 'button', class: 'cm-dots', 'aria-label': 'More', onclick: () => groupMenu(id) }, '⋯'));
    const render = () => {
      const g = G(id); if (!g) { return; }
      el.querySelector('.cm-title').textContent = g.name;
      const role = gRole(id); const locked = g.priv && !isMember(id);
      const rr = render;
      const actions = h('div', { class: 'cm-btnrow' },
        role === 'pending' ? h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => { delete db.gRole[id]; save(); toast('Request cancelled'); rr(); } }, '⏳ Cancel request')
          : role ? h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => (role === 'admin' && g.memberList.filter((m) => m.role === 'admin').length < 2 ? toast('Make someone else admin before leaving') : confirmBox('Leave group?', 'You will stop seeing posts from ' + g.name + '.', 'Leave', () => { leaveGroup(g); rr(); })) }, role === 'admin' ? '👑 Admin' : '✓ Joined')
            : h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: () => { joinGroup(g); rr(); } }, g.priv ? 'Request to join' : 'Join group'),
        isMember(id) ? h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => invite(g) }, '➕ Invite') : null,
        h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => { try { navigator.clipboard && navigator.clipboard.writeText('https://need.app/g/' + g.id); } catch (e) { /* ignore */ } toast('Group link copied'); } }, '🔗 Share'));
      const names = ['Posts', 'Members', 'Events', 'Files', 'About'];
      let content;
      if (locked && tab !== 'About') content = h('div', { class: 'cm-locked' }, h('span', { text: '🔒' }), h('strong', { text: 'This group is private' }), h('p', { class: 'cm-sub', text: 'Join to see posts, members, events and files.' }));
      else if (tab === 'Posts') content = gPosts(g, rr);
      else if (tab === 'Members') content = gMembers(g, rr, q, (v) => { q = v; });
      else if (tab === 'Events') content = gEvents(g, rr);
      else if (tab === 'Files') content = gFiles(g, rr);
      else content = gAbout(g, rr);
      const badge = canMod(id) ? (g.requests.length + g.reports.length) : 0;
      el.body.replaceChildren(cover(g, true), h('div', { class: 'cm-head' }, h('h3', { text: g.name }), h('p', { class: 'cm-sub', text: (g.priv ? '🔒 Private group' : '🌍 Public group') + ' · ' + note(mCount(g), 'member') }), actions),
        h('div', { class: 'cm-tabs', role: 'tablist' }, ...names.map((n) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(n === tab), class: n === tab ? 'on' : '', onclick: () => { tab = n; rr(); } }, n, (n === 'Members' || n === 'About') && badge ? h('i', { class: 'cm-badge', text: String(badge) }) : null))), h('div', { class: 'cm-pad' }, content));
    };
    el.render = render; render(); return el;
  }
  function groupMenu(id) {
    const g = G(id); const items = [{ label: '🔗 Copy link', fn: () => toast('Group link copied') }];
    if (isMember(id)) items.push({ label: '➕ Invite friends', fn: () => invite(g) });
    if (gRole(id) === 'admin') items.push({ label: '✏️ Edit group', fn: () => push(groupForm(g)) }, { label: '🗑️ Delete group', fn: () => confirmBox('Delete ' + g.name + '?', 'All posts, events and files will be removed for everyone.', 'Delete', () => { db.groups = db.groups.filter((x) => x.id !== id); delete db.gRole[id]; save(); document.dispatchEvent(new CustomEvent('community:changed')); toast('Group deleted'); back(); }) });
    else if (isMember(id)) items.push({ label: 'Leave group', fn: () => confirmBox('Leave group?', 'You will stop seeing posts.', 'Leave', () => { leaveGroup(g); stack[stack.length - 1].render(); }) });
    if (!canMod(id)) items.push({ label: '🚩 Report group', fn: () => { toast('Thanks. We’ll review this group.'); } });
    items.push({ label: 'Close' }); modal(g.name, [], items);
  }
  function gPosts(g, rr) {
    const wrap = h('div');
    if (isMember(g.id)) wrap.append(composer('Write something to ' + g.name + '…', people.me, (t) => { g.posts.unshift({ id: uid('gp'), who: 'me', text: t, date: new Date().toISOString(), likes: [], comments: [] }); save(); toast('Posted to ' + g.name); award(2, 'Group post', 'group-post'); const mm = g.memberList.filter((m) => m.id !== 'me'); if (mm.length && A.notify) { A.notify('like', mm[0].id, 'liked your post in ' + g.name, ['group', g.id], 6000); A.notify('comment', mm[Math.min(1, mm.length - 1)].id, 'commented on your post in ' + g.name + ': “Love this!”', ['group', g.id], 13000); } rr(); }));
    else wrap.append(h('p', { class: 'cm-sub cm-note', text: 'Join the group to post.' }));
    const list = g.posts.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || new Date(b.date) - new Date(a.date));
    if (!list.length) wrap.append(empty('No posts yet. Start the conversation!'));
    list.forEach((p) => wrap.append(postCard(g, p, { canPin: canMod(g.id), canDelete: (x) => x.who === 'me' || canMod(g.id), del: (x) => { g.posts = g.posts.filter((y) => y.id !== x.id); save(); toast('Post deleted'); rr(); }, report: (x, why) => { g.reports.push({ id: uid('r'), post: x.id, why, by: 'me' }); save(); toast('Reported to admins'); }, rerender: rr })));
    return wrap;
  }
  function gMembers(g, rr, q, setQ) {
    const wrap = h('div'); const mod = canMod(g.id);
    if (mod && g.requests.length) {
      wrap.append(h('h3', { class: 'cm-h', text: 'Join requests (' + g.requests.length + ')' }));
      g.requests.forEach((pid) => { const p = P(pid); wrap.append(h('div', { class: 'cm-row' }, avatar(p, 'cm-av'), h('span', { class: 'cm-info' }, h('strong', { text: p.name }), h('span', { class: 'cm-sub', text: '@' + p.handle })),
        h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: () => { g.requests = g.requests.filter((x) => x !== pid); g.memberList.push({ id: pid, role: 'member' }); g.members += 1; save(); toast(p.name + ' approved'); rr(); } }, 'Approve'),
        h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => { g.requests = g.requests.filter((x) => x !== pid); save(); rr(); } }, 'Decline'))); });
    }
    const search = h('input', { type: 'search', class: 'text-input', placeholder: 'Search members', value: q, 'aria-label': 'Search members' });
    const list = h('div');
    const paint = () => {
      const f = g.memberList.filter((m) => P(m.id).name.toLowerCase().includes(search.value.toLowerCase()));
      list.replaceChildren(...f.map((m) => { const p = P(m.id);
        const act = mod && m.id !== 'me' && m.role !== 'admin' ? h('button', { type: 'button', class: 'cm-dots', 'aria-label': 'Manage ' + p.name, onclick: () => modal(p.name, [], [
          { label: m.role === 'mod' ? 'Remove moderator' : 'Make moderator', fn: () => { m.role = m.role === 'mod' ? 'member' : 'mod'; save(); rr(); } },
          ...(gRole(g.id) === 'admin' ? [{ label: 'Make admin', fn: () => { m.role = 'admin'; save(); toast(p.name + ' is now an admin'); rr(); } }] : []),
          { label: 'Remove from group', danger: true, fn: () => { g.memberList = g.memberList.filter((x) => x.id !== m.id); g.members = Math.max(0, g.members - 1); save(); toast(p.name + ' removed'); rr(); } }, { label: 'Close' }]) }, '⋯') : null;
        return h('div', { class: 'cm-row' }, h('button', { type: 'button', class: 'cm-row-main', onclick: () => m.id !== 'me' && A.openProfile(m.id) }, avatar(p, 'cm-av'), h('span', { class: 'cm-info' }, h('strong', { text: m.id === 'me' ? 'You' : p.name }), h('span', { class: 'cm-sub', text: '@' + p.handle }))), m.role !== 'member' ? h('span', { class: 'cm-pill', text: m.role === 'admin' ? 'Admin' : 'Mod' }) : null, act); }));
      if (!f.length) list.append(empty('No members match.'));
    };
    search.addEventListener('input', () => { setQ(search.value); paint(); });
    wrap.append(h('h3', { class: 'cm-h', text: 'Members · ' + fmtN(mCount(g)) }), search, list); paint(); return wrap;
  }
  function invite(g) {
    const ppl = others().filter((p) => !g.memberList.some((m) => m.id === p.id)).slice(0, 8); const sent = {};
    if (!ppl.length) return toast('Everyone you know is already in');
    const list = h('div'); const paint = () => list.replaceChildren(...ppl.map((p) => h('div', { class: 'cm-row' }, avatar(p, 'cm-av'), h('span', { class: 'cm-info' }, h('strong', { text: p.name })), h('button', { type: 'button', class: 'btn btn-small ' + (sent[p.id] ? 'cm-ghost' : 'btn-primary'), onclick: () => { sent[p.id] = !sent[p.id]; if (sent[p.id]) toast('Invite sent to ' + p.name); paint(); } }, sent[p.id] ? 'Invited' : 'Invite'))));
    paint(); modal('Invite to ' + g.name, [list], [{ label: 'Done', primary: true }]);
  }
  function gEvents(g, rr) {
    const wrap = h('div'); const fmt = (d) => new Date(d).toLocaleString('en-NG', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    if (canMod(g.id)) wrap.append(h('button', { type: 'button', class: 'cm-create', onclick: () => {
      const t = h('input', { class: 'text-input', maxlength: '60', placeholder: 'Event title' }); const d = h('input', { type: 'datetime-local', class: 'text-input', value: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16) }); const pl = h('input', { class: 'text-input', maxlength: '60', placeholder: 'Place or link' });
      modal('New event', [t, d, pl], [{ label: 'Cancel' }, { label: 'Create', primary: true, fn: () => { if (!t.value.trim()) return toast('Add a title'); g.events.push({ id: uid('ev'), title: t.value.trim(), date: d.value, place: pl.value.trim() || 'TBA', going: ['me'], by: 'me' }); save(); toast('Event created'); rr(); } }]);
    } }, '＋ Create event'));
    const ev = g.events.slice().sort((a, b) => new Date(a.date) - new Date(b.date));
    if (!ev.length) wrap.append(empty('No upcoming events.'));
    ev.forEach((e) => { const going = e.going.includes('me'); wrap.append(h('div', { class: 'cm-event' }, h('div', { class: 'cm-date' }, h('b', { text: new Date(e.date).toLocaleString('en', { month: 'short' }) }), h('span', { text: String(new Date(e.date).getDate()) })),
      h('div', { class: 'cm-info' }, h('strong', { text: e.title }), h('span', { class: 'cm-sub', text: fmt(e.date) }), h('span', { class: 'cm-sub', text: '📍 ' + e.place + ' · ' + note(e.going.length + (hash(e.id) % 6), 'going') })),
      isMember(g.id) ? h('button', { type: 'button', class: 'btn btn-small ' + (going ? 'cm-ghost' : 'btn-primary'), onclick: () => { going ? e.going.splice(e.going.indexOf('me'), 1) : e.going.push('me'); save(); toast(going ? 'RSVP removed' : 'You’re going 🎉'); rr(); } }, going ? '✓ Going' : 'Going') : null,
      canMod(g.id) ? h('button', { type: 'button', class: 'cm-dots', 'aria-label': 'Delete event', onclick: () => confirmBox('Delete event?', e.title, 'Delete', () => { g.events = g.events.filter((x) => x.id !== e.id); save(); rr(); }) }, '🗑️') : null)); });
    return wrap;
  }
  function gFiles(g, rr) {
    const wrap = h('div');
    if (isMember(g.id)) { const inp = h('input', { type: 'file', hidden: true, onchange: () => { const f = inp.files[0]; if (!f) return; g.files.unshift({ id: uid('f'), name: f.name, size: f.size > 1048576 ? (f.size / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB', by: 'me', date: new Date().toISOString() }); save(); toast('File added'); rr(); } });
      wrap.append(inp, h('button', { type: 'button', class: 'cm-create', onclick: () => inp.click() }, '⬆ Upload a file')); }
    if (!g.files.length) wrap.append(empty('No files yet.'));
    g.files.forEach((f) => wrap.append(h('div', { class: 'cm-row' }, h('span', { class: 'cm-mini cm-plain', text: '📄' }), h('span', { class: 'cm-info' }, h('strong', { text: f.name }), h('span', { class: 'cm-sub', text: f.size + ' · ' + (f.by === 'me' ? 'You' : P(f.by).name) + ' · ' + ago(new Date(f.date)) })),
      h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => toast('Download started: ' + f.name) }, '⬇'), (canMod(g.id) || f.by === 'me') ? h('button', { type: 'button', class: 'cm-dots', 'aria-label': 'Delete file', onclick: () => { g.files = g.files.filter((x) => x.id !== f.id); save(); rr(); } }, '🗑️') : null)));
    return wrap;
  }
  function gAbout(g, rr) {
    const wrap = h('div', {}, h('h3', { class: 'cm-h', text: 'About' }), h('p', { class: 'cm-about', text: g.about }), h('h3', { class: 'cm-h', text: 'Group rules' }), h('p', { class: 'cm-about cm-pre', text: g.rules || 'No rules set.' }),
      h('h3', { class: 'cm-h', text: 'Admins' }), ...g.memberList.filter((m) => m.role === 'admin').map((m) => h('div', { class: 'cm-row' }, avatar(P(m.id), 'cm-av'), h('span', { class: 'cm-info' }, h('strong', { text: m.id === 'me' ? 'You' : P(m.id).name })), h('span', { class: 'cm-pill', text: 'Admin' }))));
    if (canMod(g.id)) {
      wrap.append(h('h3', { class: 'cm-h', text: 'Reports (' + g.reports.length + ')' }));
      if (!g.reports.length) wrap.append(empty('No reports. All clear ✨'));
      g.reports.forEach((r) => { const post = g.posts.find((p) => p.id === r.post); wrap.append(h('div', { class: 'cm-report' }, h('strong', { text: r.why }), h('p', { class: 'cm-sub', text: post ? '“' + post.text.slice(0, 90) + '”' : 'Post already removed' }),
        h('div', { class: 'cm-btnrow' }, post ? h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: () => { g.posts = g.posts.filter((p) => p.id !== r.post); g.reports = g.reports.filter((x) => x.post !== r.post); save(); toast('Post removed'); rr(); } }, 'Remove post') : null, h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => { g.reports = g.reports.filter((x) => x.id !== r.id); save(); rr(); } }, 'Dismiss')))); });
      if (gRole(g.id) === 'admin') wrap.append(h('div', { class: 'cm-btnrow cm-top' }, h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => push(groupForm(g)) }, '✏️ Edit group')));
    }
    return wrap;
  }

  /* ================= PAGES ================= */
  function pagesHome() {
    const el = screen('Pages'); let q = '';
    const render = () => {
      const match = (g) => g.name.toLowerCase().includes(q.toLowerCase());
      const mine = db.pages.filter((g) => db.pRole[g.id] === 'owner' && match(g)); const fol = db.pages.filter((g) => db.pRole[g.id] === 'follow' && match(g)); const more = db.pages.filter((g) => !db.pRole[g.id] && match(g));
      const row = (g) => h('div', { class: 'cm-row' }, h('button', { type: 'button', class: 'cm-row-main', onclick: () => openPage(g.id) }, mini(g), h('span', { class: 'cm-info' }, h('strong', {}, g.name, g.verified ? tick() : null), h('span', { class: 'cm-sub', text: g.cat + ' · ' + fmtN(pFollowers(g)) + ' followers' }))),
        db.pRole[g.id] === 'owner' ? h('span', { class: 'cm-pill', text: 'Owner' }) : h('button', { type: 'button', class: 'btn btn-small ' + (db.pRole[g.id] ? 'cm-ghost' : 'btn-primary'), onclick: () => { toggleFollow(g); render(); } }, db.pRole[g.id] ? 'Following' : 'Follow'));
      const search = h('input', { type: 'search', class: 'text-input', placeholder: 'Search pages', 'aria-label': 'Search pages', value: q });
      search.addEventListener('input', () => { q = search.value; const pos = search.selectionStart; render(); const s2 = el.body.querySelector('input'); s2.focus(); s2.setSelectionRange(pos, pos); });
      el.body.replaceChildren(h('div', { class: 'cm-pad' }, search, h('button', { type: 'button', class: 'cm-create', onclick: () => push(pageForm()) }, '＋ Create a page'),
        mine.length ? h('h3', { class: 'cm-h', text: 'Your pages' }) : null, ...mine.map(row),
        h('h3', { class: 'cm-h', text: 'Following' }), ...(fol.length ? fol.map(row) : [empty('You aren’t following any pages.')]),
        h('h3', { class: 'cm-h', text: 'Discover' }), ...(more.length ? more.map(row) : [empty('Nothing else to discover.')])));
    };
    el.render = render; render(); return el;
  }
  function toggleFollow(g) { if (db.pRole[g.id] === 'follow') { delete db.pRole[g.id]; toast('Unfollowed ' + g.name); } else if (!db.pRole[g.id]) { db.pRole[g.id] = 'follow'; toast('Following ' + g.name); A.notify && A.notify('page', 'a-need', 'Thanks for following ' + g.name + '. Check out their latest post.', ['page', g.id], 4000); } save(); document.dispatchEvent(new CustomEvent('community:changed')); }
  function pageForm(edit) {
    const g = edit || { name: '', cat: 'Creator', about: '', site: '', emoji: '⭐', c1: COLORS[3][0], c2: COLORS[3][1] };
    const st = { emoji: g.emoji, ci: Math.max(0, COLORS.findIndex((c) => c[0] === g.c1)) };
    const el = screen(edit ? 'Edit page' : 'Create page');
    const name = h('input', { class: 'text-input', maxlength: '50', placeholder: 'Page name', value: g.name });
    const cat = h('select', { class: 'text-input' }, ...['Creator', 'Business', 'Restaurant', 'Software company', 'News & media', 'Community', 'Public figure', 'Education'].map((c) => h('option', { value: c, text: c, selected: c === g.cat })));
    const about = h('textarea', { class: 'cm-ta', rows: '3', maxlength: '300', placeholder: 'Tell people what your page is about' }); about.value = g.about;
    const site = h('input', { class: 'text-input', maxlength: '60', placeholder: 'Website (optional)', value: g.site || '' });
    const prev = h('div'); const emo = h('div', { class: 'cm-chips' }); const col = h('div', { class: 'cm-chips' }); const err = h('p', { class: 'cm-err', hidden: true });
    const paint = () => { prev.replaceChildren(cover({ emoji: st.emoji, c1: COLORS[st.ci][0], c2: COLORS[st.ci][1] }, true));
      emo.replaceChildren(...EMOJI.map((e) => h('button', { type: 'button', class: 'cm-chip' + (e === st.emoji ? ' on' : ''), 'aria-label': 'Icon ' + e, onclick: () => { st.emoji = e; paint(); } }, e)));
      col.replaceChildren(...COLORS.map((c, i) => h('button', { type: 'button', class: 'cm-sw' + (i === st.ci ? ' on' : ''), 'aria-label': 'Colour ' + (i + 1), style: 'background:linear-gradient(135deg,' + c[0] + ',' + c[1] + ')', onclick: () => { st.ci = i; paint(); } }))); };
    paint();
    const go = h('button', { type: 'button', class: 'btn btn-primary cm-wide' }, edit ? 'Save changes' : 'Create page');
    go.addEventListener('click', () => {
      const n = name.value.trim(); if (n.length < 3) { err.hidden = false; err.textContent = 'Give your page a name (3+ characters).'; name.focus(); return; }
      const vals = { name: n, cat: cat.value, about: about.value.trim() || 'A new page.', site: site.value.trim(), emoji: st.emoji, c1: COLORS[st.ci][0], c2: COLORS[st.ci][1] };
      if (edit) { Object.assign(edit, vals); save(); toast('Page updated'); back(); document.dispatchEvent(new CustomEvent('community:changed')); return; }
      const np = fillPage(Object.assign({ id: uid('p'), likes: 0, verified: false, posts: [], products: [], reviews: [], views: [4, 8, 6, 12, 9, 15, 11] }, vals));
      db.pages.unshift(np); db.pRole[np.id] = 'owner'; save(); toast('Page created'); award(15, 'Page created', 'page-create'); document.dispatchEvent(new CustomEvent('community:changed')); swap(pagePage(np.id));
    });
    el.body.append(h('div', { class: 'cm-pad' }, prev, field('Page name', name), field('Category', cat), field('About', about), field('Website', site), field('Icon', emo), field('Colour', col), err, go)); return el;
  }
  function openPage(id) { if (!PG(id)) return toast('Page not found'); push(pagePage(id)); }
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
  function pagePage(id) {
    let tab = 'Posts';
    const owner = () => db.pRole[id] === 'owner';
    const el = screen(PG(id).name, () => h('button', { type: 'button', class: 'cm-dots', 'aria-label': 'More', onclick: () => pageMenu(id) }, '⋯'));
    const render = () => {
      const g = PG(id); if (!g) return; el.querySelector('.cm-title').textContent = g.name; const rr = render;
      const avg = g.reviews.length ? (g.reviews.reduce((s, r) => s + r.stars, 0) / g.reviews.length) : 0;
      const names = owner() ? ['Posts', 'About', 'Shop', 'Reviews', 'Insights'] : ['Posts', 'About', 'Shop', 'Reviews'];
      if (!names.includes(tab)) tab = 'Posts';
      const stats = h('div', { class: 'cm-stats' }, ...[[fmtN(pFollowers(g)), 'Followers'], [fmtN(Math.round(g.likes * 3.4 + g.views.reduce((a, b) => a + b, 0))), 'Reach / wk'], [avg ? avg.toFixed(1) + '★' : '–', note(g.reviews.length, 'review')]].map(([a, b]) => h('div', {}, h('strong', { text: a }), h('span', { text: b }))));
      const role = db.pRole[id];
      const actions = h('div', { class: 'cm-btnrow' },
        role === 'owner' ? h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => push(pageForm(g)) }, '⚙️ Manage') : h('button', { type: 'button', class: 'btn btn-small ' + (role ? 'cm-ghost' : 'btn-primary'), onclick: () => { toggleFollow(g); rr(); } }, role ? '✓ Following' : 'Follow'),
        h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => toast('Message sent to ' + g.name) }, '✉️ Message'),
        role !== 'owner' ? h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => A.openTip && A.openTip(g.name) }, '💝 Support') : null);
      let content;
      if (tab === 'Posts') content = pPosts(g, rr, owner()); else if (tab === 'About') content = pAbout(g, rr, owner()); else if (tab === 'Shop') content = pShop(g, rr, owner()); else if (tab === 'Reviews') content = pReviews(g, rr, avg); else content = pInsights(g);
      el.body.replaceChildren(cover(g, true), h('div', { class: 'cm-head' }, h('h3', {}, g.name, g.verified ? tick() : null), h('p', { class: 'cm-sub', text: g.cat }), stats, actions),
        h('div', { class: 'cm-tabs', role: 'tablist' }, ...names.map((n) => h('button', { type: 'button', role: 'tab', 'aria-selected': String(n === tab), class: n === tab ? 'on' : '', onclick: () => { tab = n; rr(); } }, n))), h('div', { class: 'cm-pad' }, content));
    };
    el.render = render; render(); return el;
  }
  function pageMenu(id) {
    const g = PG(id); const items = [{ label: '🔗 Copy link', fn: () => toast('Page link copied') }];
    if (db.pRole[id] === 'owner') items.push({ label: '✏️ Edit page', fn: () => push(pageForm(g)) }, { label: '🗑️ Delete page', fn: () => confirmBox('Delete ' + g.name + '?', 'The page, its posts, shop and reviews will be removed.', 'Delete', () => { db.pages = db.pages.filter((x) => x.id !== id); delete db.pRole[id]; save(); document.dispatchEvent(new CustomEvent('community:changed')); toast('Page deleted'); back(); }) });
    else items.push({ label: '🚩 Report page', fn: () => toast('Thanks. We’ll review this page.') });
    items.push({ label: 'Close' }); modal(g.name, [], items);
  }
  function pPosts(g, rr, own) {
    const wrap = h('div');
    if (own) wrap.append(composer('Post as ' + g.name + '…', null, (t) => { g.posts.unshift({ id: uid('pp'), text: t, date: new Date().toISOString(), likes: [], comments: [] }); save(); toast('Published as ' + g.name); award(2, 'Page post', 'page-post'); rr(); }));
    if (!g.posts.length) wrap.append(empty(own ? 'Share your first update above.' : 'No posts yet.'));
    g.posts.forEach((p) => wrap.append(postCard(g, p, { page: true, canPin: false, canDelete: () => own, del: (x) => { g.posts = g.posts.filter((y) => y.id !== x.id); save(); toast('Post deleted'); rr(); }, rerender: rr })));
    return wrap;
  }
  function pAbout(g, rr, own) {
    return h('div', {}, h('h3', { class: 'cm-h', text: 'About' }), h('p', { class: 'cm-about', text: g.about }),
      h('div', { class: 'cm-kv' }, h('span', { text: 'Category' }), h('b', { text: g.cat })), g.site ? h('div', { class: 'cm-kv' }, h('span', { text: 'Website' }), h('b', { text: g.site })) : null,
      h('div', { class: 'cm-kv' }, h('span', { text: 'Followers' }), h('b', { text: pFollowers(g).toLocaleString() })), h('div', { class: 'cm-kv' }, h('span', { text: 'Status' }), h('b', { text: g.verified ? 'Verified page ✓' : 'Not verified' })),
      own && !g.verified ? h('button', { type: 'button', class: 'btn btn-small cm-ghost cm-top', onclick: () => toast('Verification request sent') }, '✓ Request verification') : null);
  }
  const cart = store.get('cmCart', {}); const saveCart = () => store.set('cmCart', cart);
  function pShop(g, rr, own) {
    const wrap = h('div');
    if (own) wrap.append(h('button', { type: 'button', class: 'cm-create', onclick: () => {
      const n = h('input', { class: 'text-input', maxlength: '40', placeholder: 'Product name' }); const pr = h('input', { class: 'text-input', type: 'number', min: '0', placeholder: 'Price (₦)' });
      modal('Add product', [n, pr], [{ label: 'Cancel' }, { label: 'Add', primary: true, fn: () => { const price = Math.round(Number(pr.value)); if (!n.value.trim() || !(price >= 0) || pr.value === '') return toast('Enter a name and price'); g.products.push({ id: uid('pr'), name: n.value.trim(), price, emoji: ['🛍️', '🎁', '👕', '📦'][g.products.length % 4] }); save(); toast('Product added'); rr(); } }]);
    } }, '＋ Add product'));
    if (!g.products.length) wrap.append(empty(own ? 'Add products to start selling.' : 'This page has no products yet.'));
    const grid = h('div', { class: 'cm-grid' });
    g.products.forEach((p) => { const q = cart[p.id] || 0; grid.append(h('div', { class: 'cm-prod' }, h('div', { class: 'cm-prod-pic', text: p.emoji }), h('strong', { text: p.name }), h('span', { class: 'cm-price', text: money(p.price) }),
      own ? h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => { g.products = g.products.filter((x) => x.id !== p.id); save(); rr(); } }, 'Remove') : h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: () => { cart[p.id] = q + 1; saveCart(); toast('Added to cart · ' + (q + 1)); rr(); } }, q ? 'In cart (' + q + ') +' : 'Add to cart'))); });
    wrap.append(grid);
    const items = g.products.filter((p) => cart[p.id]); if (!own && items.length) { const total = items.reduce((s, p) => s + p.price * cart[p.id], 0);
      wrap.append(h('div', { class: 'cm-checkout' }, h('div', {}, h('strong', { text: note(items.reduce((s, p) => s + cart[p.id], 0), 'item') }), h('span', { class: 'cm-sub', text: ' · ' + money(total) })), h('button', { type: 'button', class: 'btn btn-primary btn-small', onclick: () => confirmOrder(g, items, total, rr) }, 'Checkout'))); }
    return wrap;
  }
  function confirmOrder(g, items, total, rr) {
    modal('Confirm order', [h('p', { class: 'cm-sub', text: items.map((p) => cart[p.id] + '× ' + p.name).join(', ') }), h('p', {}, h('strong', { text: 'Total ' + money(total) })), h('p', { class: 'cm-sub', text: 'Simulated checkout. No payment is taken.' })], [{ label: 'Cancel' }, { label: 'Place order', primary: true, fn: () => { items.forEach((p) => delete cart[p.id]); saveCart(); toast('Order placed with ' + g.name + ' 🎉'); A.notify && A.notify('order', 'a-need', 'Your order with ' + g.name + ' is confirmed. Total ' + money(total), ['page', g.id], 3000); rr(); } }]);
  }
  function pReviews(g, rr, avg) {
    const wrap = h('div'); const mine = g.reviews.find((r) => r.who === 'me');
    const dist = [5, 4, 3, 2, 1].map((s) => g.reviews.filter((r) => r.stars === s).length);
    wrap.append(h('div', { class: 'cm-rating' }, h('div', { class: 'cm-rating-big' }, h('strong', { text: avg ? avg.toFixed(1) : '–' }), h('span', { class: 'cm-stars', text: stars(Math.round(avg)) }), h('span', { class: 'cm-sub', text: note(g.reviews.length, 'review') })),
      h('div', { class: 'cm-dist' }, ...dist.map((n, i) => h('div', {}, h('span', { text: 5 - i + '★' }), h('i', {}, h('b', { style: 'width:' + (g.reviews.length ? (n / g.reviews.length * 100) : 0) + '%' })), h('span', { text: String(n) }))))));
    if (db.pRole[g.id] !== 'owner') {
      let sel = mine ? mine.stars : 0; const ta = h('textarea', { class: 'cm-ta', rows: '2', maxlength: '300', placeholder: 'Share your experience' }); ta.value = mine ? mine.text : '';
      const row = h('div', { class: 'cm-starpick' }); const sub = h('button', { type: 'button', class: 'btn btn-small btn-primary' }, mine ? 'Update review' : 'Post review');
      const paint = () => row.replaceChildren(...[1, 2, 3, 4, 5].map((n) => h('button', { type: 'button', class: n <= sel ? 'on' : '', 'aria-label': n + ' star' + (n > 1 ? 's' : ''), onclick: () => { sel = n; paint(); } }, '★'))); paint();
      sub.addEventListener('click', () => { if (!sel) return toast('Pick a star rating'); if (mine) { mine.stars = sel; mine.text = ta.value.trim(); mine.date = new Date().toISOString(); } else g.reviews.unshift({ id: uid('rv'), who: 'me', stars: sel, text: ta.value.trim(), date: new Date().toISOString() }); save(); toast('Review saved'); A.notify && A.notify('page', 'a-need', g.name + ' thanked you for your review', ['page', g.id], 6000); rr(); });
      wrap.append(h('div', { class: 'cm-writerev' }, h('strong', { text: mine ? 'Your review' : 'Write a review' }), row, ta, sub, mine ? h('button', { type: 'button', class: 'btn btn-small cm-ghost', onclick: () => { g.reviews = g.reviews.filter((r) => r.who !== 'me'); save(); rr(); } }, 'Delete') : null));
    }
    g.reviews.forEach((r) => wrap.append(h('div', { class: 'cm-review' }, avatar(P(r.who), 'cm-av'), h('div', {}, h('strong', { text: r.who === 'me' ? 'You' : P(r.who).name }), h('span', { class: 'cm-sub', text: ' · ' + ago(new Date(r.date)) }), h('div', { class: 'cm-stars', text: stars(r.stars) }), r.text ? h('p', { text: r.text }) : null))));
    return wrap;
  }
  function pInsights(g) {
    const total = g.views.reduce((a, b) => a + b, 0);
    return h('div', {}, h('h3', { class: 'cm-h', text: 'Last 7 days' }), h('div', { class: 'cm-insights' }, h('div', { class: 'cm-bars' }, ...g.views.map((v, i) => h('i', { style: 'height:' + Math.max(8, v) + '%', title: 'Day ' + (i + 1) }))), h('span', { class: 'cm-sub', text: 'Page visits per day' })),
      h('div', { class: 'cm-stats' }, ...[[String(total * 13), 'Visits'], [String(g.posts.reduce((s, p) => s + p.likes.length + hash(p.id) % 14, 0)), 'Post likes'], [String(g.reviews.length), 'Reviews']].map(([a, b]) => h('div', {}, h('strong', { text: a }), h('span', { text: b })))));
  }

  function closeAll() { const n = stack.length; if (!n) return; while (stack.length) stack.pop().remove(); skipPop = true; try { history.go(-n); } catch (e) { skipPop = false; } }
  A.cm = { push, back, swap, modal, confirmBox, screen, closeAll, stack };

  /* ---------- wire up ---------- */
  A.openGroups = () => push(groupsHome()); A.openPages = () => push(pagesHome()); A.openGroup = openGroup; A.openPage = openPage;
  A.recData = {
    get GROUPS() { return db.groups; }, get PAGES() { return db.pages; }, gState: new Proxy({}, { get: (_, k) => db.gRole[k], set: (_, k, v) => { if (v === 'member') { const g = G(k); if (g && !g.priv) { joinGroup(g); } else if (g) { joinGroup(g); } } else db.gRole[k] = v; return true; }, deleteProperty: (_, k) => { delete db.gRole[k]; return true; } }),
    gSave: () => {}, pState: new Proxy({}, { get: (_, k) => db.pRole[k], set: (_, k, v) => { db.pRole[k] = v; save(); document.dispatchEvent(new CustomEvent('community:changed')); return true; } }), pSave: () => {},
    openGroup: (g) => openGroup(g.id), openPage: (g) => openPage(g.id)
  };
  (A.menuExtras || []).forEach((m) => { if (/Groups/.test(m.label)) { m.fn = A.openGroups; m.count = () => Object.keys(db.gRole).length; } if (/Pages/.test(m.label)) { m.fn = A.openPages; m.count = () => Object.keys(db.pRole).length; } });
  document.addEventListener('community:changed', () => { const t = stack[stack.length - 1]; if (t && t.render && !t.isConnected === false) { /* top screen repaints itself on its own actions */ } });
})();
