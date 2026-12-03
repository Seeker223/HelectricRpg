/* Preview: nested comments, groups, pages, monetization */
(() => {
  'use strict';
  const A = window.NeedApp; if (!A) return;
  const { h, store, toast, people, posts, ago, avatar, richText } = A;
  const others = () => Object.values(people).filter((p) => p.id !== 'me');
  const hash = (s) => s.split('').reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const note = (n, k) => n + ' ' + k + (n === 1 ? '' : 's');
  const fmtN = (n) => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'K' : String(n);
  const money = (n) => '₦' + n.toLocaleString('en-NG');
  const back = (title, onback) => h('div', { class: 'ns-top' }, h('button', { type: 'button', class: 'ns-back', 'aria-label': 'Back', onpointerdown: (e) => e.stopPropagation(), onclick: onback }, '←'), h('h2', { class: 'sheet-title', text: title }));

  /* ================= NESTED COMMENTS ================= */
  const threads = store.get('threads', {});
  const POOL = ['Exactly this.', 'Strong point, thanks for sharing.', 'I see it differently, but fair.', 'Can you say more about that?', 'Agreed 100%.', 'This made my day 😂', 'Facts. Community first.', 'Well said!'];
  function kids(node, depth) {
    const seeded = [];
    const hv = hash(node.id);
    if (depth < 3 && hv % 3 !== 0) {
      const ppl = others(); const n = 1 + (hv % 2);
      for (let i = 0; i < n; i++) seeded.push({ id: node.id + '.s' + i, who: ppl[(hv + i * 3) % ppl.length].id, text: POOL[(hv + i * 5) % POOL.length], date: new Date(Date.now() - (30 + (hv % 400) + i * 12) * 60000).toISOString(), depth: depth + 1 });
    }
    return seeded.concat((threads[node.id] || []).map((r) => Object.assign({ depth: depth + 1 }, r)));
  }
  const liked = store.get('nsLikes', {});
  function nestedComments(postId) {
    const post = posts[postId]; if (!post) return;
    A.openSheet({
      label: 'Comments', className: 'comments-sheet',
      build(panel) {
        const title = h('h2', { class: 'sheet-title' });
        const list = h('ul', { class: 'comment-list ns-thread' });
        const body = h('div', { class: 'sheet-body' }, list);
        const input = h('input', { type: 'text', class: 'comment-input', placeholder: 'Add a comment…', maxlength: '500', enterkeyhint: 'send' });
        const replyBar = h('div', { class: 'ns-replying', hidden: true });
        let target = null; const open = new Set();
        const setTarget = (node) => {
          target = node; replyBar.hidden = !node;
          if (node) { const w = people[node.who] || people.me; replyBar.replaceChildren(h('span', { text: 'Replying to ' }), h('strong', { text: w.name }), h('button', { type: 'button', class: 'ns-x', 'aria-label': 'Cancel reply', onclick: () => setTarget(null) }, '✕')); input.focus(); }
        };
        function row(node, depth) {
          const w = people[node.who] || people.me;
          const ch = kids(node, depth); const isOpen = open.has(node.id);
          const lk = liked[node.id]; const base = hash(node.id) % 12;
          const like = h('button', { type: 'button', class: 'comment-act' + (lk ? ' on' : ''), onclick: () => { liked[node.id] = !liked[node.id]; store.set('nsLikes', liked); paint(); } }, lk ? '♥' : '♡', ' ', String(base + (lk ? 1 : 0)));
          const rep = h('button', { type: 'button', class: 'comment-act', onclick: () => setTarget(node) }, 'Reply');
          const li = h('li', { class: 'comment ns-c ns-d' + Math.min(depth, 3) },
            h('button', { type: 'button', class: 'comment-avatar', onclick: () => A.openProfile(w.id) }, avatar(w)),
            h('div', { class: 'comment-main' },
              h('div', { class: 'comment-top' }, h('span', { class: 'comment-name', text: w.name }), h('time', { class: 'comment-time', text: ago(new Date(node.date)) })),
              h('p', { class: 'comment-text' }, richText(node.text)),
              h('div', { class: 'comment-actions' }, like, rep,
                ch.length ? h('button', { type: 'button', class: 'comment-act ns-toggle', onclick: () => { isOpen ? open.delete(node.id) : open.add(node.id); paint(); } }, (isOpen ? '▾ Hide ' : '▸ View ') + note(ch.length, 'reply').replace('replys', 'replies')) : null)));
          const out = [li];
          if (isOpen) ch.forEach((c) => out.push(...row(c, depth + 1)));
          return out;
        }
        function paint() {
          const items = post.comments.filter((c) => !A.isBlocked(c.who));
          let total = items.length; items.forEach((c) => { total += kids(c, 0).length; });
          title.textContent = 'Comments (' + total + ')';
          list.replaceChildren(...items.flatMap((c) => row(c, 0)));
          A.updateCounts(postId);
        }
        const send = h('button', { type: 'submit', class: 'btn btn-primary btn-send', disabled: true }, 'Post');
        input.addEventListener('input', () => { send.disabled = !input.value.trim(); });
        const form = h('form', { class: 'comment-form', autocomplete: 'off' }, input, send);
        form.addEventListener('submit', (e) => {
          e.preventDefault(); const text = input.value.trim(); if (!text) return;
          const c = { id: postId + '-m' + Date.now(), who: 'me', text, date: new Date().toISOString() };
          if (target) { (threads[target.id] = threads[target.id] || []).push(c); store.set('threads', threads); open.add(target.id); setTarget(null); }
          else { post.comments.unshift(c); (A.myComments[postId] = A.myComments[postId] || []).unshift(c); store.set('comments', A.myComments); if (post.mine) A.persistMyPosts(); }
          input.value = ''; send.disabled = true; paint();
        });
        panel.append(h('div', { class: 'sheet-head' }, title), body, replyBar, form);
        // preview: expand first thread
        const first = post.comments[0]; if (first) { open.add(first.id); const k = kids(first, 0); if (k[0]) open.add(k[0].id); }
        paint(); return [];
      }
    });
  }
  A.nestedComments = nestedComments;

  /* ================= GROUPS ================= */
  const GROUPS = [
    { id: 'g1', name: 'Lagos Builders', emoji: '🏗️', c1: '#0ea5e9', c2: '#6366f1', members: 12400, priv: false, about: 'Founders, engineers and makers building from Lagos. Share wins, ask for help.' },
    { id: 'g2', name: 'Naija Creators Hub', emoji: '🎬', c1: '#f43f5e', c2: '#f59e0b', members: 8730, priv: false, about: 'Video, music, photo and writing. Collabs welcome.' },
    { id: 'g3', name: 'Need Support Circle', emoji: '💚', c1: '#10b981', c2: '#14b8a6', members: 2150, priv: true, about: 'A kind space to talk, vent and cheer each other on.' },
    { id: 'g4', name: 'Campus Connect', emoji: '🎓', c1: '#8b5cf6', c2: '#ec4899', members: 5320, priv: false, about: 'Students across Nigerian campuses sharing notes, events and gigs.' },
    { id: 'g5', name: 'Fuel & Economy Talk', emoji: '⛽', c1: '#f59e0b', c2: '#ef4444', members: 3980, priv: false, about: 'Civil discussion about prices, policy and daily life.' }
  ];
  const gState = store.get('groups', { g1: 'admin', g3: 'member' });
  const gSave = () => store.set('groups', gState);
  const gCover = (g, cls) => h('div', { class: 'ns-cover ' + (cls || ''), style: 'background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')' }, h('span', { class: 'ns-cover-emoji', text: g.emoji }));
  function openGroups() {
    A.openSheet({
      label: 'Groups', className: 'ns-sheet',
      build(panel) {
        const body = h('div', { class: 'sheet-body' });
        function paint() {
          const mine = GROUPS.filter((g) => gState[g.id]); const more = GROUPS.filter((g) => !gState[g.id]);
          const card = (g) => h('div', { class: 'ns-row' },
            h('button', { type: 'button', class: 'ns-row-main', onclick: () => openGroup(g) },
              h('span', { class: 'ns-mini', style: 'background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')', text: g.emoji }),
              h('span', { class: 'ns-info' }, h('strong', { text: g.name }), h('span', { class: 'ns-sub', text: (g.priv ? '🔒 Private' : '🌍 Public') + ' · ' + note(g.members + (gState[g.id] ? 1 : 0), 'member') }))),
            gState[g.id] ? h('span', { class: 'ns-pill', text: gState[g.id] === 'admin' ? 'Admin' : 'Joined' }) :
              h('button', { type: 'button', class: 'btn btn-primary btn-small', onclick: () => { gState[g.id] = 'member'; gSave(); toast('Joined ' + g.name); paint(); } }, g.priv ? 'Request' : 'Join'));
          body.replaceChildren(
            h('button', { type: 'button', class: 'ns-create', onclick: () => createGroup(paint) }, h('span', { text: '＋' }), ' Create a group'),
            h('h3', { class: 'ns-h', text: 'Your groups' }), ...mine.map(card),
            h('h3', { class: 'ns-h', text: 'Discover' }), ...more.map(card));
        }
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Groups' })), body); paint();
      }
    });
  }
  function createGroup(done) {
    const name = prompt ? null : null; // preview: simple creator
    const n = 'My new group ' + (GROUPS.length - 4);
    GROUPS.push({ id: 'g' + Date.now(), name: n, emoji: '✨', c1: '#6366f1', c2: '#ec4899', members: 0, priv: false, about: 'A new group.' });
    gState[GROUPS[GROUPS.length - 1].id] = 'admin'; gSave(); toast('Group created'); done();
  }
  function openGroup(g) {
    A.openSheet({
      label: g.name, className: 'ns-sheet',
      build(panel) {
        const body = h('div', { class: 'sheet-body' });
        const ppl = others(); const ids = Object.keys(posts);
        function paint() {
          const role = gState[g.id];
          const feed = [0, 1, 2].map((i) => { const w = ppl[(hash(g.id) + i * 2) % ppl.length]; const txt = [['Anyone going to the meetup this weekend? Drop a 🙋 below.', 'Pinned'], ['Quick question — what tools are you all using for design handoff?', ''], ['Shared a resource list in the files tab. Hope it helps!', '']][i];
            return h('div', { class: 'ns-gpost' },
              h('div', { class: 'ns-gpost-top' }, avatar(w, 'ns-av'), h('div', {}, h('strong', { text: w.name }), h('span', { class: 'ns-sub', text: ' · ' + ago(new Date(Date.now() - (i + 1) * 3.2 * 3600000)) })), txt[1] ? h('span', { class: 'ns-pill ns-pin', text: '📌 ' + txt[1] }) : null),
              h('p', { text: txt[0] }), h('div', { class: 'ns-gpost-act' }, h('span', { text: '♡ ' + (12 + i * 7) }), h('span', { text: '💬 ' + (3 + i * 2) }))); });
          body.replaceChildren(
            gCover(g, 'ns-cover-lg'),
            h('div', { class: 'ns-gh' }, h('h3', { text: g.name }), h('p', { class: 'ns-sub', text: (g.priv ? '🔒 Private group' : '🌍 Public group') + ' · ' + note(g.members + (role ? 1 : 0), 'member') }), h('p', { class: 'ns-about', text: g.about }),
              h('div', { class: 'ns-faces' }, ...ppl.slice(0, 6).map((p) => avatar(p, 'ns-face')), h('span', { class: 'ns-sub', text: '+' + fmtN(g.members) })),
              h('div', { class: 'ns-btnrow' },
                role ? h('button', { type: 'button', class: 'btn btn-small ns-ghost', onclick: () => { if (role === 'admin') return toast('Admins can’t leave yet'); delete gState[g.id]; gSave(); paint(); } }, role === 'admin' ? '👑 Admin' : '✓ Joined') : h('button', { type: 'button', class: 'btn btn-primary btn-small', onclick: () => { gState[g.id] = 'member'; gSave(); paint(); } }, g.priv ? 'Request to join' : 'Join group'),
                h('button', { type: 'button', class: 'btn btn-small ns-ghost', onclick: () => toast('Invite link copied') }, '🔗 Invite'),
                role === 'admin' ? h('button', { type: 'button', class: 'btn btn-small ns-ghost', onclick: () => toast('Moderation: 2 reports to review') }, '🛡️ Moderate') : null)),
            h('div', { class: 'ns-tabs' }, h('b', { class: 'on', text: 'Posts' }), h('b', { text: 'Members' }), h('b', { text: 'Events' }), h('b', { text: 'Files' })),
            ...feed);
        }
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: g.name })), body); paint();
      }
    });
  }

  /* ================= PAGES ================= */
  const PAGES = [
    { id: 'p1', name: 'NEED For Softwares', cat: 'Software company', emoji: '🧩', c1: '#111827', c2: '#4b5563', likes: 48200, verified: true, about: 'Building tools that put people first. Home of Need AI and Helectric Hender.' },
    { id: 'p2', name: 'Helectric Hender', cat: 'Social app', emoji: '⚡', c1: '#e11d48', c2: '#f97316', likes: 31900, verified: true, about: 'The social MMO RPG. Roll, rise and rule.' },
    { id: 'p3', name: 'Mama Put Kitchen', cat: 'Restaurant', emoji: '🍲', c1: '#f59e0b', c2: '#dc2626', likes: 6120, verified: false, about: 'Home-style Nigerian food, delivered hot.' },
    { id: 'p4', name: 'Lagos Tech Weekly', cat: 'News & media', emoji: '📰', c1: '#2563eb', c2: '#06b6d4', likes: 15470, verified: false, about: 'The week in Nigerian tech, every Friday.' }
  ];
  const pState = store.get('pages', { p1: 'follow' });
  const pSave = () => store.set('pages', pState);
  const pCover = (g, cls) => h('div', { class: 'ns-cover ' + (cls || ''), style: 'background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')' }, h('span', { class: 'ns-cover-emoji', text: g.emoji }));
  const badge = () => h('span', { class: 'ns-verified', title: 'Verified', text: '✓' });
  function openPages() {
    A.openSheet({
      label: 'Pages', className: 'ns-sheet',
      build(panel) {
        const body = h('div', { class: 'sheet-body' });
        function paint() {
          body.replaceChildren(
            h('button', { type: 'button', class: 'ns-create', onclick: () => { PAGES.push({ id: 'p' + Date.now(), name: 'My new page', cat: 'Creator', emoji: '⭐', c1: '#8b5cf6', c2: '#ec4899', likes: 0, verified: false, about: 'A new page.' }); pState[PAGES[PAGES.length - 1].id] = 'owner'; pSave(); toast('Page created'); paint(); } }, h('span', { text: '＋' }), ' Create a page'),
            h('h3', { class: 'ns-h', text: 'Pages' }),
            ...PAGES.map((g) => h('div', { class: 'ns-row' },
              h('button', { type: 'button', class: 'ns-row-main', onclick: () => openPage(g) },
                h('span', { class: 'ns-mini', style: 'background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')', text: g.emoji }),
                h('span', { class: 'ns-info' }, h('strong', {}, g.name, g.verified ? badge() : null), h('span', { class: 'ns-sub', text: g.cat + ' · ' + fmtN(g.likes + (pState[g.id] === 'follow' ? 1 : 0)) + ' followers' }))),
              pState[g.id] === 'owner' ? h('span', { class: 'ns-pill', text: 'Owner' }) :
                h('button', { type: 'button', class: 'btn btn-small ' + (pState[g.id] ? 'ns-ghost' : 'btn-primary'), onclick: () => { pState[g.id] ? delete pState[g.id] : (pState[g.id] = 'follow'); pSave(); paint(); } }, pState[g.id] ? 'Following' : 'Follow'))));
        }
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Pages' })), body); paint();
      }
    });
  }
  function openPage(g) {
    A.openSheet({
      label: g.name, className: 'ns-sheet',
      build(panel) {
        const body = h('div', { class: 'sheet-body' });
        function paint() {
          const st = pState[g.id]; const ppl = others();
          const stats = h('div', { class: 'ns-stats' }, ...[[fmtN(g.likes + (st === 'follow' ? 1 : 0)), 'Followers'], [fmtN(Math.round(g.likes * 3.4)), 'Reach / wk'], ['4.8★', 'Rating']].map(([a, b]) => h('div', {}, h('strong', { text: a }), h('span', { text: b }))));
          const ins = st === 'owner' || g.id === 'p1' ? h('div', { class: 'ns-insights' }, h('strong', { text: '📊 Page insights (admin)' }), h('div', { class: 'ns-bars' }, ...[40, 62, 48, 80, 70, 95, 88].map((v) => h('i', { style: 'height:' + v + '%' }))), h('span', { class: 'ns-sub', text: 'Last 7 days · +12% engagement' })) : null;
          body.replaceChildren(pCover(g, 'ns-cover-lg'),
            h('div', { class: 'ns-gh' }, h('h3', {}, g.name, g.verified ? badge() : null), h('p', { class: 'ns-sub', text: g.cat }), h('p', { class: 'ns-about', text: g.about }), stats,
              h('div', { class: 'ns-btnrow' },
                h('button', { type: 'button', class: 'btn btn-small ' + (st ? 'ns-ghost' : 'btn-primary'), onclick: () => { st ? delete pState[g.id] : (pState[g.id] = 'follow'); pSave(); paint(); } }, st === 'owner' ? '⚙️ Manage' : st ? '✓ Following' : 'Follow'),
                h('button', { type: 'button', class: 'btn btn-small ns-ghost', onclick: () => toast('Message sent to ' + g.name) }, '✉️ Message'),
                h('button', { type: 'button', class: 'btn btn-small ns-ghost', onclick: () => openTip(g.name) }, '💝 Support'))),
            ins,
            h('div', { class: 'ns-tabs' }, h('b', { class: 'on', text: 'Posts' }), h('b', { text: 'About' }), h('b', { text: 'Shop' }), h('b', { text: 'Reviews' })),
            ...[0, 1].map((i) => h('div', { class: 'ns-gpost' }, h('div', { class: 'ns-gpost-top' }, h('span', { class: 'ns-mini ns-sm', style: 'background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')', text: g.emoji }), h('div', {}, h('strong', {}, g.name, g.verified ? badge() : null), h('span', { class: 'ns-sub', text: ' · ' + ago(new Date(Date.now() - (i + 1) * 5 * 3600000)) }))),
              h('p', { text: i ? 'Behind the scenes of this week’s build. Thank you for the feedback! 🙏' : 'Big announcement coming Friday. Follow the page so you don’t miss it.' }), h('div', { class: 'ns-gpost-act' }, h('span', { text: '♡ ' + (240 + i * 90) }), h('span', { text: '💬 ' + (31 + i * 14) }), h('span', { text: '↗ Share' })))));
        }
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: g.name })), body); paint();
      }
    });
  }

  /* ================= MONETIZATION ================= */
  const mon = store.get('mon', { balance: 184500, subs: 312, tips: 58, tier: 'plus' });
  const mSave = () => store.set('mon', mon);
  const TIERS = [{ id: 'basic', name: 'Supporter', price: 500, perks: ['Supporter badge', 'Early posts'] }, { id: 'plus', name: 'Insider', price: 1500, perks: ['Everything in Supporter', 'Subscriber-only posts', 'Monthly live Q&A'] }, { id: 'vip', name: 'Inner circle', price: 5000, perks: ['Everything in Insider', 'Private group access', 'Shoutout & 1:1 chat'] }];
  function openTip(name) {
    A.openSheet({
      label: 'Send a tip', className: 'ns-sheet ns-small',
      build(panel) {
        let amt = 1000; const grid = h('div', { class: 'ns-amts' });
        const go = h('button', { type: 'button', class: 'btn btn-primary ns-wide' });
        function paint() { grid.replaceChildren(...[200, 500, 1000, 2000, 5000, 10000].map((a) => h('button', { type: 'button', class: 'ns-amt' + (a === amt ? ' on' : ''), onclick: () => { amt = a; paint(); } }, money(a)))); go.textContent = 'Send ' + money(amt) + ' tip'; }
        go.addEventListener('click', () => { toast('Tip of ' + money(amt) + ' sent to ' + name + ' 💝'); document.querySelector('.sheet-backdrop')?.click(); });
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Support ' + name })), h('div', { class: 'sheet-body' }, h('p', { class: 'ns-sub', text: '100% goes to the creator, minus a 5% platform fee.' }), grid, h('input', { class: 'text-input', placeholder: 'Add a message (optional)' }), go)); paint();
      }
    });
  }
  function openCreatorHub() {
    A.openSheet({
      label: 'Creator Hub', className: 'ns-sheet',
      build(panel) {
        const body = h('div', { class: 'sheet-body' });
        function paint() {
          const mrr = mon.subs * 1100;
          body.replaceChildren(
            h('div', { class: 'ns-balance' }, h('span', { class: 'ns-sub ns-w', text: 'Available balance' }), h('strong', { text: money(mon.balance) }), h('span', { class: 'ns-sub ns-w', text: '+' + money(23400) + ' this week' }),
              h('div', { class: 'ns-btnrow' }, h('button', { type: 'button', class: 'btn btn-small ns-light', onclick: () => { if (mon.balance < 5000) return toast('Minimum payout ₦5,000'); toast('Payout of ' + money(mon.balance) + ' requested'); mon.balance = 0; mSave(); paint(); } }, '⬇ Withdraw'), h('button', { type: 'button', class: 'btn btn-small ns-light', onclick: () => toast('Bank linked: GTBank •••• 4821') }, '🏦 Bank'))),
            h('div', { class: 'ns-stats' }, ...[[String(mon.subs), 'Subscribers'], [money(mrr), 'Monthly'], [String(mon.tips), 'Tips']].map(([a, b]) => h('div', {}, h('strong', { text: a }), h('span', { text: b })))),
            h('div', { class: 'ns-insights' }, h('strong', { text: 'Earnings · last 7 days' }), h('div', { class: 'ns-bars ns-green' }, ...[30, 45, 38, 70, 55, 90, 76].map((v) => h('i', { style: 'height:' + v + '%' }))), h('span', { class: 'ns-sub', text: 'Subscriptions 62% · Tips 28% · Ads share 10%' })),
            h('h3', { class: 'ns-h', text: 'Subscription tiers' }),
            ...TIERS.map((t) => h('div', { class: 'ns-tier' + (mon.tier === t.id ? ' on' : '') }, h('div', { class: 'ns-tier-top' }, h('strong', { text: t.name }), h('span', { class: 'ns-price', text: money(t.price) + '/mo' })), h('ul', {}, ...t.perks.map((p) => h('li', { text: p }))),
              h('button', { type: 'button', class: 'btn btn-small ' + (mon.tier === t.id ? 'ns-ghost' : 'btn-primary'), onclick: () => { mon.tier = t.id; mSave(); toast('Tier highlighted: ' + t.name); paint(); } }, mon.tier === t.id ? 'Featured tier' : 'Feature this tier'))),
            h('h3', { class: 'ns-h', text: 'Ways to earn' }),
            ...[['💝', 'Tips', 'Fans send one-off support on any post', 'On'], ['🔒', 'Subscriber-only posts', 'Lock posts behind a tier', 'On'], ['📣', 'Ad revenue share', 'Earn from ads on your posts (500+ followers)', 'Eligible'], ['🛍️', 'Shop & links', 'Sell products from your page', 'Set up']].map(([e, a, b, c]) => h('div', { class: 'ns-row' }, h('span', { class: 'ns-mini ns-plain', text: e }), h('span', { class: 'ns-info' }, h('strong', { text: a }), h('span', { class: 'ns-sub', text: b })), h('span', { class: 'ns-pill', text: c }))));
        }
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: '💰 Creator Hub' })), body); paint();
      }
    });
  }
  A.recData = { GROUPS, PAGES, gState, gSave, pState, pSave, openGroup, openPage };
  A.openGroups = openGroups; A.openPages = openPages; A.openCreatorHub = openCreatorHub; A.openTip = openTip;
  A.menuExtras.push({ label: '👥 Groups', count: () => Object.keys(gState).length, fn: openGroups }, { label: '📄 Pages', count: () => Object.keys(pState).length, fn: openPages }, { label: '💰 Creator Hub', fn: openCreatorHub });
})();
