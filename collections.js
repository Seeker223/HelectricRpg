/*
 * Collections: curated bundles of posts and people, rolled through card by card.
 * Add from a post's menu or from a profile. Stored on this device ("need.collections").
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A) return;
  const { h, store, toast, people, posts } = A;
  const cols = store.get('collections', {});
  const save = () => store.set('collections', cols);
  const changed = () => document.dispatchEvent(new CustomEvent('collections:changed'));
  const EMOJIS = ['📚', '⭐', '🔥', '💡', '🎨', '🌟', '🎯', '💚'];
  const has = (c, type, id) => c.items.some((i) => i.type === type && i.id === id);
  const live = (c) => c.items.filter((i) => (i.type === 'post' ? posts[i.id] : people[i.id]));
  const note = (n, k) => n + ' ' + k + (n === 1 ? '' : 's');

  function create(name, emoji) {
    const id = 'c' + Date.now().toString(36);
    cols[id] = { id, name: name.trim().slice(0, 40), emoji: emoji || EMOJIS[0], items: [], created: new Date().toISOString() };
    save(); changed();
    if (A.award) A.award(10, 'Collection created', 'collections');
    return cols[id];
  }
  function toggle(c, type, id) {
    const i = c.items.findIndex((x) => x.type === type && x.id === id);
    if (i >= 0) { c.items.splice(i, 1); toast('Removed from ' + c.name); }
    else { c.items.push({ type, id, at: Date.now() }); toast('Added to ' + c.name); if (A.award) A.award(2, 'Collected', 'collected'); }
    save(); changed();
  }

  /* ---------- add-to picker ---------- */
  function openAddTo(type, id) {
    A.openSheet({
      label: 'Add to collection',
      className: 'saved-sheet',
      build(panel) {
        const list = h('div', { class: 'saved-list' });
        const nameIn = h('input', { type: 'text', class: 'text-input', maxlength: '40', placeholder: 'New collection name', 'aria-label': 'New collection name' });
        const addBtn = h('button', { type: 'button', class: 'btn btn-primary btn-small', disabled: true }, 'Create');
        nameIn.addEventListener('input', () => { addBtn.disabled = !nameIn.value.trim(); });
        function paint() {
          const all = Object.values(cols);
          list.replaceChildren(...(all.length ? all.map((c) => h('div', { class: 'saved-row' },
            h('button', { type: 'button', class: 'saved-open', 'aria-pressed': String(has(c, type, id)), onclick: () => { toggle(c, type, id); paint(); } },
              h('span', { class: 'col-emoji', text: c.emoji }),
              h('span', { class: 'saved-main' }, h('strong', { text: c.name }), h('span', { class: 'saved-text', text: note(c.items.length, 'item') })),
              h('span', { class: 'col-check' + (has(c, type, id) ? ' on' : ''), text: has(c, type, id) ? '✓' : '+' }))))
            : [h('p', { class: 'comment-empty', text: 'No collections yet. Create your first one below.' })]));
        }
        addBtn.addEventListener('click', () => {
          const c = create(nameIn.value); nameIn.value = ''; addBtn.disabled = true; toggle(c, type, id); paint();
        });
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Add to collection' })),
          h('div', { class: 'sheet-body' }, h('div', { class: 'col-new' }, nameIn, addBtn), list));
        paint();
      }
    });
  }
  A.openAddToCollection = openAddTo;
  A.postMenuExtras = (p) => [{ label: 'Add to collection', fn: () => openAddTo('post', p.id) }];

  /* ---------- roll viewer ---------- */
  function openRoller(c, start) {
    const items = live(c);
    if (!items.length) { toast('Add something to this collection first'); return; }
    let i = Math.min(start || 0, items.length - 1);
    const opener = document.activeElement;
    const card = h('div', { class: 'roll-card-wrap' });
    const dots = h('div', { class: 'roll-dots' });
    const prev = h('button', { type: 'button', class: 'roll-nav', 'aria-label': 'Previous' }, '‹');
    const next = h('button', { type: 'button', class: 'roll-nav', 'aria-label': 'Next' }, '›');
    const close = h('button', { type: 'button', class: 'search-back', 'aria-label': 'Close' }, '✕');
    const screen = h('div', { class: 'roll-screen', role: 'dialog', 'aria-modal': 'true', 'aria-label': c.name },
      h('div', { class: 'search-bar' }, close, h('h2', { class: 'orbit-title', text: c.emoji + ' ' + c.name })), dots,
      h('div', { class: 'roll-stage' }, prev, card, next));
    screen.style.zIndex = '2600';
    document.body.append(screen);
    requestAnimationFrame(() => requestAnimationFrame(() => { screen.classList.add('open'); close.focus({ preventScroll: true }); }));
    function body(it) {
      if (it.type === 'person') {
        const p = people[it.id];
        return [A.avatar(p, 'avatar-xl'), h('h3', { text: p.name }), h('p', { class: 'profile-handle', text: '@' + p.handle }), h('p', { class: 'roll-text', text: p.bio }),
          h('button', { type: 'button', class: 'btn btn-outline', onclick: () => A.openProfile(it.id) }, 'Open profile')];
      }
      const p = posts[it.id]; const who = people[p.author];
      return [h('div', { class: 'roll-who' }, A.avatar(who, 'avatar-md'), h('div', null, h('strong', { text: who.name }), h('span', { class: 'profile-post-time', text: ' ' + A.ago(p.date) }))),
        p.image ? h('img', { class: 'roll-img', src: p.image, alt: '', draggable: 'false' }) : null,
        h('p', { class: 'roll-text', text: A.postLabel(p) }),
        h('button', { type: 'button', class: 'btn btn-outline', onclick: () => { end(); A.closeAllSheets(); A.goToPost(p.id); } }, 'Open in feed')];
    }
    let dir = 1;
    function paint() {
      const it = items[i];
      const el = h('div', { class: 'roll-card ' + (dir > 0 ? 'from-r' : 'from-l') }, ...body(it));
      card.replaceChildren(el);
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
      dots.replaceChildren(...items.map((_, k) => h('button', { type: 'button', class: 'roll-dot' + (k === i ? ' on' : ''), 'aria-label': 'Item ' + (k + 1), onclick: () => { dir = k >= i ? 1 : -1; i = k; paint(); } })));
      card.setAttribute('aria-label', (i + 1) + ' of ' + items.length);
    }
    const go = (d) => { dir = d; i = (i + d + items.length) % items.length; paint(); };
    prev.onclick = () => go(-1); next.onclick = () => go(1);
    const onKey = (e) => {
      if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('.sheet-backdrop')) { e.preventDefault(); end(); }
    };
    window.addEventListener('keydown', onKey);
    let sx = null;
    card.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    card.addEventListener('pointerup', (e) => { if (sx !== null && Math.abs(e.clientX - sx) > 50) go(e.clientX < sx ? 1 : -1); sx = null; });
    function end() { window.removeEventListener('keydown', onKey); screen.classList.remove('open'); setTimeout(() => screen.remove(), 250); if (opener && opener.focus) try { opener.focus({ preventScroll: true }); } catch (_) { /* ignore */ } }
    close.addEventListener('click', end);
    paint();
  }

  /* ---------- one collection ---------- */
  function openCollection(id) {
    const c = cols[id]; if (!c) return;
    A.openSheet({
      label: c.name,
      className: 'saved-sheet',
      build(panel, api) {
        const list = h('div', { class: 'saved-list' });
        const rollBtn = h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { api.close(); setTimeout(() => openRoller(c, 0), 80); } }, '🎴 Roll through');
        function paint() {
          const items = live(c);
          rollBtn.disabled = !items.length;
          list.replaceChildren(...(items.length ? items.map((it, k) => {
            const isP = it.type === 'person'; const p = isP ? people[it.id] : posts[it.id]; const who = isP ? p : people[p.author];
            return h('div', { class: 'saved-row' },
              h('button', { type: 'button', class: 'saved-open', onclick: () => { api.close(); setTimeout(() => openRoller(c, k), 80); } },
                A.avatar(who, 'avatar-md'),
                h('span', { class: 'saved-main' }, h('strong', { text: who.name }), h('span', { class: 'saved-text', text: isP ? 'Person · @' + who.handle : A.postLabel(p) }))),
              h('button', { type: 'button', class: 'saved-remove', 'aria-label': 'Remove from collection', onclick: () => { toggle(c, it.type, it.id); paint(); } }, '×'));
          }) : [h('p', { class: 'comment-empty', text: 'Empty. Use “Add to collection” on a post menu or a profile.' })]));
        }
        const share = h('button', { type: 'button', class: 'btn btn-outline', onclick: async () => {
          const text = c.emoji + ' ' + c.name + ' on Need AI\n' + live(c).map((it) => '• ' + (it.type === 'person' ? people[it.id].name : people[posts[it.id].author].name + ': ' + A.postLabel(posts[it.id]).slice(0, 60))).join('\n');
          try { if (navigator.share) await navigator.share({ title: c.name, text }); else { await navigator.clipboard.writeText(text); toast('Collection copied'); } } catch (_) { /* cancelled */ }
        } }, 'Share');
        const rename = h('button', { type: 'button', class: 'btn btn-outline', onclick: () => {
          const n = prompt('Rename collection', c.name); if (n && n.trim()) { c.name = n.trim().slice(0, 40); save(); changed(); api.close(); setTimeout(() => openCollection(id), 80); }
        } }, 'Rename');
        const del = h('button', { type: 'button', class: 'btn btn-outline', onclick: () => {
          api.close(); setTimeout(() => A.openActionSheet('Delete “' + c.name + '”?', [{ label: 'Delete collection', danger: true, fn: () => { delete cols[id]; save(); changed(); toast('Collection deleted'); } }, { label: 'Cancel', fn: () => {} }]), 80);
        } }, 'Delete');
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: c.emoji + ' ' + c.name })),
          h('div', { class: 'sheet-body' }, h('div', { class: 'profile-actions' }, rollBtn), h('div', { class: 'col-actions' }, share, rename, del), list));
        paint();
      }
    });
  }

  /* ---------- all collections ---------- */
  function openCollections() {
    A.openSheet({
      label: 'Collections',
      className: 'saved-sheet',
      build(panel, api) {
        const list = h('div', { class: 'saved-list' });
        let emoji = EMOJIS[0];
        const nameIn = h('input', { type: 'text', class: 'text-input', maxlength: '40', placeholder: 'Name a new collection', 'aria-label': 'Collection name', 'data-autofocus': '' });
        const addBtn = h('button', { type: 'button', class: 'btn btn-primary btn-small', disabled: true }, 'Create');
        const em = h('div', { class: 'chips col-emojis' }, EMOJIS.map((e) => h('button', { type: 'button', class: 'chip' + (e === emoji ? ' on' : ''), 'aria-label': 'Icon ' + e, onclick: (ev) => { emoji = e; em.querySelectorAll('.chip').forEach((b) => b.classList.toggle('on', b === ev.currentTarget)); } }, e)));
        nameIn.addEventListener('input', () => { addBtn.disabled = !nameIn.value.trim(); });
        function paint() {
          const all = Object.values(cols).sort((a, b) => b.created.localeCompare(a.created));
          list.replaceChildren(...(all.length ? all.map((c) => h('div', { class: 'saved-row' },
            h('button', { type: 'button', class: 'saved-open', onclick: () => { api.close(); setTimeout(() => openCollection(c.id), 80); } },
              h('span', { class: 'col-emoji', text: c.emoji }),
              h('span', { class: 'saved-main' }, h('strong', { text: c.name }), h('span', { class: 'saved-text', text: note(live(c).length, 'item') }))))) : [h('p', { class: 'comment-empty', text: 'Group posts and people you love into collections, then roll through them like a deck.' })]));
        }
        addBtn.addEventListener('click', () => { create(nameIn.value, emoji); nameIn.value = ''; addBtn.disabled = true; paint(); });
        nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !addBtn.disabled) { e.preventDefault(); addBtn.click(); } });
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Collections' })),
          h('div', { class: 'sheet-body' }, h('div', { class: 'col-new' }, nameIn, addBtn), em, list));
        paint();
      }
    });
  }
  A.openCollections = openCollections;
  A.menuExtras.push({ label: '🗂️ Collections', count: () => Object.keys(cols).length, fn: openCollections });

  /* "Add to collection" on other people's profiles, appended after originals' extras */
  const prevExtras = A.profileExtras;
  A.profileExtras = (person) => {
    const base = prevExtras ? prevExtras(person) : null;
    if (person.id === 'me') return base;
    const btn = h('button', { type: 'button', class: 'link-btn', onclick: () => openAddTo('person', person.id) }, '🗂️ Add to collection');
    if (base) { base.append(btn); return base; }
    return h('div', { class: 'profile-extras' }, btn);
  };
  A.resetCollections = () => { Object.keys(cols).forEach((k) => delete cols[k]); save(); changed(); };
})();
