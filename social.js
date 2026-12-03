/*
 * Social feed features:
 *  - "What's on your mind?" composer (text + photo, drafts), delete own posts
 *  - For you / Following tabs
 *  - post menu (save, copy link, hide, follow, block, report, delete)
 *  - Saved posts sheet
 *  - photo lightbox
 *  - endless feed (generated sample posts as you scroll)
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A) return;
  const { h, store, toast, people, posts, follows, saved, hidden } = A;
  const feed = document.querySelector('.feed');
  if (!feed) return;

  /* ---------- feed header: composer bar + tabs ---------- */
  let tab = 'foryou';
  const meAvatar = h('img', { class: 'avatar composer-avatar', alt: '', src: people.me.avatar });
  const composerBtn = h('button', { type: 'button', class: 'composer-open' }, 'What’s on your mind?');
  const photoBtn = h('button', { type: 'button', class: 'composer-photo', 'aria-label': 'Add a photo to a new post' }, '🖼️');
  const tabForYou = h('button', { type: 'button', class: 'feed-tab active', role: 'tab', 'aria-selected': 'true' }, 'For you');
  const tabFollowing = h('button', { type: 'button', class: 'feed-tab', role: 'tab', 'aria-selected': 'false' }, 'Following');
  const emptyMsg = h('p', { class: 'feed-empty', hidden: true });
  const top = h('div', { class: 'feed-top' },
    h('div', { class: 'composer-bar' }, meAvatar, composerBtn, photoBtn),
    h('div', { class: 'feed-tabs', role: 'tablist' }, tabForYou, tabFollowing));
  const end = h('div', { id: 'feed-end', class: 'feed-end', role: 'status' });
  feed.prepend(top);
  top.after(emptyMsg);
  feed.append(end);

  const hasFollows = () => Object.keys(follows).some((k) => follows[k]);
  function applyFeedFilter() {
    let shown = 0;
    Object.values(posts).forEach((p) => {
      A.applyVisibility(p);
      const out = tab === 'following' && hasFollows() && !p.rand && !(follows[p.author] || p.author === 'me');
      p.el.classList.toggle('tab-hidden', out);
      if (!out && !p.el.hidden) shown++;
    });
    emptyMsg.hidden = shown > 0 && !(tab === 'following' && !hasFollows());
    if (tab === 'following' && !hasFollows()) { emptyMsg.textContent = 'You are not following anyone yet, so here are suggested posts. Tap a circle to follow someone.'; return; }
    emptyMsg.textContent = tab === 'following'
      ? 'Posts from people you follow will show up here. Tap a circle to find someone to follow.'
      : 'Nothing to show right now.';
  }
  function setTab(t) {
    tab = t;
    [[tabForYou, 'foryou'], [tabFollowing, 'following']].forEach(([el, k]) => { el.classList.toggle('active', k === t); el.setAttribute('aria-selected', String(k === t)); });
    applyFeedFilter();
    feed.scrollTo({ top: 0 });
  }
  tabForYou.addEventListener('click', () => setTab('foryou'));
  tabFollowing.addEventListener('click', () => setTab('following'));
  ['feed:refilter', 'follow:change', 'post:added', 'post:removed', 'blocked:change'].forEach((t) => document.addEventListener(t, applyFeedFilter));
  document.addEventListener('me:changed', () => { meAvatar.src = people.me.avatar; });

  /* ---------- post composer ---------- */
  function openPostComposer(pickPhoto) {
    A.openSheet({
      label: 'Create post',
      className: 'composer-sheet',
      build(panel, api) {
        let images = [];
        const MAX = 6;
        const area = h('textarea', { class: 'post-text-input', maxlength: '500', rows: '5', placeholder: 'Share something with the community… use #hashtags and @mentions', 'aria-label': 'Post text', 'data-autofocus': '' });
        area.value = store.get('draft', '');
        const count = h('span', { class: 'composer-count', text: area.value.length + '/500' });
        const previews = h('div', { class: 'composer-thumbs', hidden: true });
        const file = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'sr-only', id: 'post-file' });
        const pick = h('label', { class: 'btn btn-outline composer-pick', for: 'post-file' }, '🖼️ Add photos');
        const paintThumbs = () => {
          previews.hidden = !images.length;
          previews.replaceChildren(...images.map((src, i) => h('div', { class: 'thumb' }, h('img', { src, alt: 'Selected photo ' + (i + 1) }),
            h('button', { type: 'button', class: 'thumb-x', 'aria-label': 'Remove photo ' + (i + 1), onclick: () => { images.splice(i, 1); paintThumbs(); refresh(); } }, '×'))));
          pick.textContent = !images.length ? '🖼️ Add photos' : images.length >= MAX ? '🖼️ ' + images.length + '/' + MAX + ' photos' : '🖼️ Add more (' + images.length + '/' + MAX + ')';
          pick.classList.toggle('disabled', images.length >= MAX);
          file.disabled = images.length >= MAX;
        };
        const post = h('button', { type: 'button', class: 'btn btn-primary composer-post', disabled: true }, 'Post');
        let ex = null;
        const refresh = () => { post.disabled = (!area.value.trim() && !images.length && !(ex && ex.hasContent && ex.hasContent())) || !!(ex && !ex.valid()); };
        ex = A.composerExtras ? A.composerExtras({ onChange: refresh, getText: () => area.value, setText: (t) => { area.value = t.slice(0, 500); area.dispatchEvent(new Event('input')); area.focus(); } }) : null;

        area.addEventListener('input', () => { count.textContent = area.value.length + '/500'; store.set('draft', area.value); refresh(); });
        file.addEventListener('change', async () => {
          const picked = Array.from(file.files || []).slice(0, MAX - images.length);
          if (Array.from(file.files || []).length > picked.length) toast('You can add up to ' + MAX + ' photos per post');
          file.value = '';
          let bad = 0;
          for (const f of picked) {
            try { images.push(await A.resizeImage(f, picked.length + images.length > 1 ? 800 : 900)); } catch (_) { bad++; }
          }
          if (bad) toast(bad + ' file' + (bad > 1 ? 's' : '') + ' could not be read as an image');
          paintThumbs(); refresh();
        });

        post.addEventListener('click', () => {
          const text = area.value.trim();
          if (!text && !images.length && !(ex && ex.hasContent && ex.hasContent())) return;
          const id = 'u' + Date.now().toString(36);
          const extra = ex ? ex.data() : null;
          const p = A.addPost(Object.assign({ id, author: 'me', date: new Date(), text, image: images[0] || null, images: images.slice(), baseLikes: 0 }, extra || {}), { position: 'start' });
          if (!A.persistMyPosts()) toast('Not enough storage to keep this post after you reload. Try a smaller photo.');
          else toast('Posted');
          store.set('draft', '');
          api.close();
          if (tab === 'following') applyFeedFilter();
          feed.scrollTo({ top: 0, behavior: 'smooth' });
          p.el.classList.add('flash'); setTimeout(() => p.el.classList.remove('flash'), 1800);
          document.dispatchEvent(new CustomEvent('post:created', { detail: { id } }));
        });

        panel.append(
          h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Create post' })),
          h('div', { class: 'sheet-body' },
            h('div', { class: 'composer-who' }, A.avatar(people.me), h('strong', { text: people.me.name })),
            area, count, previews, h('div', { class: 'composer-row' }, pick), file, ex ? ex.node : null),
          h('div', { class: 'composer-foot' }, post));
        refresh();
        if (pickPhoto) setTimeout(() => file.click(), 350);
      }
    });
  }
  composerBtn.addEventListener('click', () => openPostComposer(false));
  photoBtn.addEventListener('click', () => openPostComposer(true));
  A.openPostComposer = openPostComposer;

  /* ---------- post menu ---------- */
  function confirmDelete(id) {
    A.openActionSheet('Delete this post?', [
      { label: 'Delete post', danger: true, fn: () => { A.removePost(id); toast('Post deleted'); } },
      { label: 'Cancel', fn: () => {} }
    ]);
  }
  document.addEventListener('post:menu', (e) => {
    const p = posts[e.detail.id];
    if (!p) return;
    const person = people[p.author];
    const link = location.href.split('#')[0] + '#' + p.id;
    const actions = [
      { label: saved[p.id] ? 'Remove from saved' : 'Save post', fn: () => { if (saved[p.id]) delete saved[p.id]; else saved[p.id] = true; store.set('saved', saved); A.updateCounts(p.id); document.dispatchEvent(new CustomEvent('saved:change')); toast(saved[p.id] ? 'Saved to your bookmarks' : 'Removed from saved'); } },
      { label: 'Copy link', fn: () => { try { navigator.clipboard.writeText(link).then(() => toast('Link copied')); } catch (_) { toast('Could not copy'); } } }
    ];
    if (p.mine) {
      actions.push({ label: 'Delete post', danger: true, fn: () => confirmDelete(p.id) });
    } else {
      actions.push(
        { label: follows[p.author] ? 'Unfollow ' + person.name : 'Follow ' + person.name, fn: () => { if (follows[p.author]) delete follows[p.author]; else follows[p.author] = true; store.set('follows', follows); document.dispatchEvent(new CustomEvent('follow:change', { detail: { id: p.author } })); toast(follows[p.author] ? 'Following ' + person.name : 'Unfollowed ' + person.name); } },
        { label: 'Hide this post', fn: () => { hidden[p.id] = true; store.set('hidden', hidden); applyFeedFilter(); toast('Post hidden. You can restore hidden posts in Settings.'); } },
        { label: 'Block @' + person.handle, danger: true, fn: () => A.setBlocked(p.author, true) },
        { label: 'Report post', danger: true, fn: () => A.openReport('this post') });
    }
    if (A.postMenuExtras) actions.splice(2, 0, ...A.postMenuExtras(p));
    A.openActionSheet('Post options', actions);
  });

  /* ---------- saved posts ---------- */
  function openSaved() {
    A.openSheet({
      label: 'Saved posts',
      className: 'saved-sheet',
      build(panel, api) {
        const list = h('div', { class: 'saved-list' });
        const empty = h('p', { class: 'comment-empty', text: 'Nothing saved yet. Tap the bookmark on a post to keep it here.' });
        function paint() {
          const items = Object.keys(saved).map((id) => posts[id]).filter(Boolean).sort((a, b) => b.date - a.date);
          empty.hidden = items.length > 0;
          list.replaceChildren(...items.map((p) => {
            const who = people[p.author];
            const row = h('div', { class: 'saved-row' },
              h('button', { type: 'button', class: 'saved-open', onclick: () => { A.closeAllSheets(); A.goToPost(p.id); } },
                A.avatar(who, 'avatar-md'),
                h('span', { class: 'saved-main' },
                  h('strong', { text: who.name }),
                  h('span', { class: 'saved-text', text: A.postLabel(p) }),
                  h('span', { class: 'profile-post-time', text: A.ago(p.date) }))),
              h('button', { type: 'button', class: 'saved-remove', 'aria-label': 'Remove from saved', onclick: () => { delete saved[p.id]; store.set('saved', saved); A.updateCounts(p.id); document.dispatchEvent(new CustomEvent('saved:change')); paint(); } }, '×'));
            return row;
          }));
        }
        paint();
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Saved posts' })), h('div', { class: 'sheet-body' }, list, empty));
      }
    });
  }
  A.openSaved = openSaved;

  /* ---------- photo lightbox ---------- */
  function openImage(src, list, start) {
    if (document.getElementById('lightbox')) return;
    const items = list && list.length ? list : [src]; let i = start || 0;
    const img = h('img', { src: items[i], alt: 'Full size photo', draggable: 'false' });
    const close = h('button', { type: 'button', class: 'lb-close', 'aria-label': 'Close photo' }, '×');
    const count = h('span', { class: 'lb-count', hidden: items.length < 2 });
    const prev = h('button', { type: 'button', class: 'lb-nav lb-prev', 'aria-label': 'Previous photo', hidden: items.length < 2 }, '‹');
    const next = h('button', { type: 'button', class: 'lb-nav lb-next', 'aria-label': 'Next photo', hidden: items.length < 2 }, '›');
    const box = h('div', { id: 'lightbox', class: 'lightbox', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Photo' }, img, count, prev, next, close);
    box.style.zIndex = '7000';
    document.body.append(box);
    const show = (d) => { i = (i + d + items.length) % items.length; img.src = items[i]; count.textContent = (i + 1) + '/' + items.length; };
    show(0);
    const done = () => { box.classList.remove('open'); setTimeout(() => box.remove(), 200); window.removeEventListener('keydown', onKey, true); };
    const onKey = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); done(); }
      else if (items.length > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); show(e.key === 'ArrowRight' ? 1 : -1); }
    };
    window.addEventListener('keydown', onKey, true);
    let sx = null;
    box.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    box.addEventListener('click', (e) => {
      if (e.target === prev) { show(-1); return; }
      if (e.target === next) { show(1); return; }
      if (sx !== null && Math.abs(e.clientX - sx) > 50 && items.length > 1) { show(e.clientX < sx ? 1 : -1); return; }
      done();
    });
    requestAnimationFrame(() => { box.classList.add('open'); close.focus({ preventScroll: true }); });
  }
  feed.addEventListener('click', (e) => {
    const img = e.target.closest && e.target.closest('.Post_pic.photo img');
    if (!img) return;
    const multi = img.closest('.multi');
    if (multi) { const all = [...multi.querySelectorAll('img')]; openImage(img.src, all.map((x) => x.src), all.indexOf(img)); }
    else openImage(img.currentSrc || img.src);
  });
  A.openImage = openImage;

  /* ---------- endless feed (sample posts) ---------- */
  const texts = [
    'Just shipped a small feature after three late nights. Worth every minute! #buildinpublic #NEED',
    'Lagos traffic taught me patience, and also how to plan my day around the bridge. #Lagos #Life',
    'Reminder: drink water, take breaks and back up your files. Future you says thanks. #ProductivityTips',
    'Anyone else excited for the new search on NEED? Typos are finally forgiven! @needai #NEED #AI',
    'Sunday jollof, good music and zero emails. Perfect reset. #Weekend #Food',
    'Learning to code is less about syntax and more about not giving up on the third error message. #Developers #Learning',
    'Solar panels on the roof have cut my power bill in half. Highly recommend looking into it. #Solar #Energy',
    'What is one tool you could not work without? Mine is a notebook and a very cheap pen. #Tools',
    'Small business tip: reply to every customer message within the hour. It changes everything. #Business #Tips',
    'Photo walk through the city this morning. The light was unreal. #Photography #Lagos',
    'Teaching my niece to build her first website. She picked pink for everything and I have no regrets. #Coding #Family',
    'We need more safe spaces online where people can disagree kindly. Let us keep building this one. #Community',
    'Fuel, food and rent: three things every household budget is fighting this year. How are you coping? #Economy #Nigeria',
    'Open source is the best classroom. Read other people’s code, then send your first pull request. #OpenSource #Developers',
    'Coffee at 6am, stand-up at 9am, bug found at 4pm. A normal Tuesday. #DevLife',
    'Good design is invisible until it is missing. Pay attention to the small details today. #Design #UX',
    'Grateful for everyone who showed up to the community meetup. The ideas in that room were something else. #Community #Meetup',
    'New to the community and loving the vibes already. Say hi if you are around! #Welcome'
  ];
  const commentPool = ['Facts!', 'Love this.', 'Well said 👏', 'Same here honestly.', 'Thanks for sharing this.', 'This made my day.', 'Needed to hear that today.', 'Count me in!', 'Great point.', 'So true.'];
  const photoPool = ['IMG_20261031_193955_252.jpg', 'IMG_20261031_193955_660.jpg', 'IMG_20261031_193955_640.jpg', 'IMG_20261031_193954_928.jpg', 'IMG_20261031_194004_079.jpg', 'Screenshot_20261112_101214_Quibbles.jpg', 'Screenshot_20261112_101900_Quibbles.jpg'];
  const specials = {
    2: { capsule: true, text: 'I sealed this one a while ago. Hope it was worth the wait! #TimeCapsule' },
    5: { text: 'Which should we build next on NEED? Vote below. #Poll', poll: { options: [['Group chats', 124], ['Voice notes', 88], ['Live rooms', 64], ['A marketplace', 41]] } },
    9: { text: 'Tea or coffee for the long coding sessions? #Poll #DevLife', poll: { options: [['Coffee', 210], ['Tea', 95], ['Water, honestly', 40]] } }
  };
  const MAX_GENERATED = 36;
  let generated = 0;

  function lastDate() {
    const ds = Object.values(posts).filter((p) => !p.mine).map((p) => p.date.getTime());
    return ds.length ? Math.min.apply(null, ds) : Date.now();
  }
  function generatePosts(n) {
    let when = lastDate();
    for (let k = 0; k < n && generated < MAX_GENERATED; k++) {
      const i = generated++;
      const personIds = Object.keys(people).filter((id) => /^t\d+$/.test(id));
      const author = personIds[(i * 7 + 3) % personIds.length];
      when -= (3 + ((i * 5) % 9)) * 3600 * 1000;
      const id = 'g' + (i + 1);
      const commenters = personIds.filter((_, j) => (j + i) % 7 === 0).slice(0, (i % 3));
      const special = specials[i] || {};
      A.addPost({
        id, author, date: new Date(when),
        text: special.text || texts[i % texts.length],
        poll: special.poll ? { options: special.poll.options.map((o) => ({ text: o[0], votes: o[1] })), endsAt: new Date(Date.now() + 20 * 3600 * 1000).toISOString() } : null,
        unlockAt: special.capsule ? Date.now() + 45000 : null,
        image: i % 3 === 1 ? 'assets/' + photoPool[(i * 2) % photoPool.length] : null,
        baseLikes: 12 + ((i * 97) % 480),
        comments: commenters.map((who, j) => ({ id: id + '-s' + j, who, text: commentPool[(i + j) % commentPool.length], date: new Date(when + (j + 1) * 20 * 60000).toISOString() }))
      }, { position: 'end' });
    }
    applyFeedFilter();
  }
  let loading = false;
  function renderEnd() {
    end.replaceChildren(generated >= MAX_GENERATED
      ? h('p', { class: 'feed-caught', text: 'You are all caught up ✨' })
      : h('span', { class: 'feed-spinner', 'aria-label': 'Loading more posts' }));
  }
  function loadMore() {
    if (loading || generated >= MAX_GENERATED) return;
    loading = true;
    setTimeout(() => { generatePosts(4); loading = false; renderEnd(); if (generated < MAX_GENERATED && end.getBoundingClientRect().top < feed.getBoundingClientRect().bottom + 200) loadMore(); }, 500);
  }
  renderEnd();
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => { if (entries.some((en) => en.isIntersecting)) loadMore(); }, { root: feed, rootMargin: '300px' }).observe(end);
  } else {
    feed.addEventListener('scroll', () => { if (feed.scrollTop + feed.clientHeight > feed.scrollHeight - 300) loadMore(); });
  }

  /* ---------- #u-handle deep links ---------- */
  if (/^#u-/.test(location.hash)) {
    const handle = location.hash.slice(3).toLowerCase();
    const person = Object.values(people).find((x) => x.handle === handle);
    if (person) setTimeout(() => A.openProfile(person.id), 400);
  }

  applyFeedFilter();
})();
