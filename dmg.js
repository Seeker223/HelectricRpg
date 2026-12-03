/*
 * DMG: Deleted Message Graveyard (delete-content, vawulence layer).
 *  - Delete flow: every post delete asks "DMG-delete" or "Delete permanently".
 *  - DMG-delete sends the post to the Graveyard, earns DMG Points and turns it into an artifact.
 *  - Graveyard screen: rank, points, power, My graveyard, The Gate, Artifacts.
 *  - Random power at first sign-in: Incrementor, Decrementor or Necromancer.
 *  - Owners can always restore a post or erase it from DMG forever.
 * Demo only: everything is stored in localStorage (need.dmg).
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A) return;
  const { h, store, toast } = A;

  /* ---------- state ---------- */
  const db = Object.assign({ points: 0, items: [], power: null, peeks: 1, opened: {}, publicArchiveConsent: false, history: [] }, store.get('dmg', null) || {});
  // Migrate incomplete records from earlier prototype builds without discarding user data.
  if (!Array.isArray(db.items)) db.items = [];
  if (!db.opened || typeof db.opened !== 'object') db.opened = {};
  if (!Array.isArray(db.history)) db.history = [];
  db.items.forEach((it) => {
    if (!it.artifactId) it.artifactId = 'DMG-' + String(it.id || Date.now()).replace(/[^a-zA-Z0-9]/g, '').slice(-10).toUpperCase();
    if (!it.sourceType) it.sourceType = it.video ? 'Video post' : it.audio ? 'Audio post' : (it.images && it.images.length) || it.image ? 'Image post' : 'Text post';
    if (!Array.isArray(it.history)) it.history = [{ action: 'ARCHIVED', at: it.deletedAt || new Date().toISOString() }];
  });
  db.points = Math.max(0, Number(db.points) || 0);
  db.peeks = Math.max(0, Number(db.peeks) || 0);
  db.publicArchiveConsent = db.publicArchiveConsent === true;
  let storageWarningShown = false;
  function save() {
    if (store.setSafe('dmg', db)) return true;
    // Never mutate the live Graveyard just to make localStorage accept it.
    // Keep the full records in memory and attempt a compact persisted copy.
    const compact = Object.assign({}, db, {
      items: db.items.map((it) => Object.assign({}, it, {
        images: [], image: null,
        video: it.video ? { id: it.video.id, dur: it.video.dur, w: it.video.w, h: it.video.h, poster: null } : null,
        audio: it.audio ? { id: it.audio.id, dur: it.audio.dur } : null,
        hadMedia: !!(it.hadMedia || it.image || (it.images || []).length || it.video || it.audio)
      }))
    });
    const saved = store.setSafe('dmg', compact);
    if (!storageWarningShown) {
      storageWarningShown = true;
      toast(saved
        ? 'Device storage is nearly full. Media previews may not survive a reload in this demo.'
        : 'Device storage is full. DMG changes may not survive a reload.');
    }
    return saved;
  }

  const RANKS = [
    { n: 'Mortal', min: 0, icon: '🧍', note: 'Surface Hender. Nothing deleted yet.' },
    { n: 'Ghost', min: 100, icon: '👻', note: 'You can see faint outlines of what was deleted.' },
    { n: 'Reaper', min: 500, icon: '💀', note: 'The Gate is open to you.' },
    { n: 'Gatekeeper', min: 5000, icon: '🗝️', note: 'You guard the Graveyard.' }
  ];
  const POINTS = { post: 10 };
  const POWERS = {
    Incrementor: { icon: '⚡', blurb: 'You can like a post more than once: x10, x50, x100.' },
    Decrementor: { icon: '🧛🏾', blurb: 'You can steal likes from one post and move them to another.' },
    Necromancer: { icon: '👁️', blurb: 'You can open The Gate and see what others deleted.' }
  };
  const TIERS = {
    common: { label: 'Common', unit: 'Brick', icon: '🧱', layer: 'Shallow layer' },
    rare: { label: 'Rare', unit: 'Circuit', icon: '⚙️', layer: 'Mid layer' },
    legendary: { label: 'Legendary', unit: 'Core', icon: '🔮', layer: 'Deep layer' }
  };

  const rankOf = (pts) => RANKS.reduce((r, x) => (pts >= x.min ? x : r), RANKS[0]);
  const nextRank = (pts) => RANKS.find((x) => x.min > pts) || null;
  const gateOpen = () => db.power === 'Necromancer' || db.points >= 500;

  function tierOf(p) {
    const len = (p.text || '').length + (p.title || '').length;
    const imgs = Array.isArray(p.images) ? p.images.length : (p.image ? 1 : 0);
    const score = len / 80 + imgs * 2 + (p.video ? 3 : 0) + (p.audio ? 2 : 0);
    return score >= 6 ? 'legendary' : score >= 3 ? 'rare' : 'common';
  }
  function snapshot(p) {
    const sourceImages = Array.isArray(p.images) ? p.images : (p.image ? [p.image] : []);
    const imgs = sourceImages.filter((s) => typeof s === 'string').slice(0, 3);
    return {
      id: p.id, artifactId: 'DMG-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
      author: p.author || 'me', origin: p.author || 'me', sourceType: p.video ? 'Video post' : p.audio ? 'Audio post' : (sourceImages.length ? 'Image post' : 'Text post'), text: p.text || '', title: p.title || '',
      images: imgs, image: imgs[0] || null,
      video: p.video || null, audio: p.audio || null, poll: p.poll || null,
      comments: Array.isArray(p.comments) ? p.comments : [], extraLikes: p.extraLikes || 0,
      hadMedia: !!(p.video || p.audio || sourceImages.length > imgs.length),
      date: p.date instanceof Date ? p.date.toISOString() : p.date,
      deletedAt: new Date().toISOString(), tier: tierOf(p), points: POINTS.post
    };
  }
  function recordHistory(it, action, note) {
    const entry = { artifactId: it.artifactId, action, at: new Date().toISOString(), note: note || '' };
    it.history = Array.isArray(it.history) ? it.history : [];
    it.history.push({ action, at: entry.at, note: entry.note });
    db.history.unshift(entry);
    db.history = db.history.slice(0, 150);
  }
  const labelOf = (it) => (it.title ? it.title + (it.text ? ' · ' + it.text : '') : it.text) || (it.images && it.images.length ? 'Photo post' : 'Post');

  A.dmgPower = {
    get: () => db.power,
    set(name) { db.power = name; save(); document.documentElement.dataset.power = name || ''; document.dispatchEvent(new CustomEvent('power:changed', { detail: { power: name } })); }
  };
  document.documentElement.dataset.power = db.power || '';

  /* ---------- real removal (bypasses our chooser) ---------- */
  const origRemove = A.removePost;
  let bypass = false;
  function realRemove(id, options) { bypass = true; try { origRemove(id, options); } finally { bypass = false; } }

  function ghostCard(it, before) {
    const g = h('div', { class: 'dmg-ghost', role: 'status' },
      h('span', { class: 'dmg-ghost-ico', 'aria-hidden': 'true', text: '👻' }),
      h('span', { class: 'dmg-ghost-main' }, h('b', { text: 'Sent to DMG' }), h('span', { text: ' You deleted a post. It lives in the Graveyard now. +' + it.points + ' DMG' })),
      h('button', { type: 'button', class: 'dmg-ghost-go', onclick: () => openDMG('mine') }, 'Open'),
      h('button', { type: 'button', class: 'dmg-ghost-x', 'aria-label': 'Dismiss', onclick: () => g.remove() }, '×'));
    before.before(g);
  }

  function dmgDelete(p) {
    const before = rankOf(db.points);
    const it = snapshot(p);
    db.items.unshift(it);
    recordHistory(it, 'ARCHIVED', 'Post moved from the feed into the DMG Graveyard.');
    db.points += it.points;
    save();
    ghostCard(it, p.el);
    // Keep IndexedDB media blobs while the post is recoverable in DMG.
    realRemove(p.id, { preserveMedia: true });
    const after = rankOf(db.points);
    toast(after.n !== before.n ? after.icon + ' Rank up: ' + after.n + '! +' + it.points + ' DMG' : '💀 Sent to DMG. +' + it.points + ' points');
    document.dispatchEvent(new CustomEvent('dmg:changed'));
  }

  function chooser(p) {
    const preview = A.postLabel ? A.postLabel(p) : (p.text || 'Post');
    A.openSheet({
      label: 'Delete this post',
      className: 'dmg-choose',
      build(panel, api) {
        const pick = (fn) => () => { api.close(); setTimeout(fn, 80); };
        panel.append(
          h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Delete this post' })),
          h('div', { class: 'sheet-body' },
            h('p', { class: 'dmg-quote', text: '“' + String(preview).slice(0, 90) + '”' }),
            h('button', { type: 'button', class: 'dmg-opt dmg-opt-main', onclick: pick(() => dmgDelete(p)) },
              h('span', { class: 'dmg-opt-ico', 'aria-hidden': 'true', text: '💀' }),
              h('span', { class: 'dmg-opt-text' },
                h('b', { text: 'DMG-delete' }),
                h('span', { text: 'Goes to the Graveyard. Earns +' + POINTS.post + ' DMG Points and becomes an artifact. You can restore it or erase it any time.' })),
              h('span', { class: 'dmg-opt-tag', text: 'Graveyard' })),
            h('button', { type: 'button', class: 'dmg-opt dmg-opt-od', onclick: pick(() => { realRemove(p.id); toast('OD done. Deleted permanently, nothing kept in DMG.'); }) },
              h('span', { class: 'dmg-opt-ico', 'aria-hidden': 'true', text: '🔥' }),
              h('span', { class: 'dmg-opt-text' },
                h('b', { text: 'OD · Object Deletion' }),
                h('span', { text: 'Permanent. Gone for good. Nothing is kept in DMG, no points, and nobody can bring it back.' })),
              h('span', { class: 'dmg-opt-tag od', text: 'Permanent' })),
            h('button', { type: 'button', class: 'dmg-cancel', onclick: api.close }, 'Cancel')));
      }
    });
  }
  A.removePost = function (id) {
    if (bypass) return origRemove(id);
    const p = A.posts[id];
    if (p) chooser(p);
  };
  // the old "Delete this post?" confirm is replaced by the chooser above
  const origSheet = A.openActionSheet;
  A.openActionSheet = function (title, actions) {
    if (title === 'Delete this post?') {
      const go = (actions || []).find((a) => a && a.danger);
      if (go) {
        go.fn();
        // the old code toasts "Post deleted" straight after; the chooser is only opening, so hide it
        const t = document.getElementById('toast'); if (t) t.classList.remove('show');
        return;
      }
    }
    return origSheet.apply(this, arguments);
  };

  /* ---------- restore / erase ---------- */
  function restore(it) {
    if (A.posts[it.id]) {
      toast('This post is already in your feed.');
      return;
    }
    recordHistory(it, 'RESTORED', 'Artifact returned to the social feed.');
    db.items = db.items.filter((x) => x.id !== it.id);
    db.points = Math.max(0, db.points - (Number(it.points) || 0));
    save();
    A.addPost({
      id: it.id, author: 'me', date: it.date, title: it.title, text: it.text,
      image: it.image || (it.images || [])[0] || null, images: it.images || [],
      video: it.video || null, audio: it.audio || null, poll: it.poll || null,
      comments: it.comments || [], extraLikes: it.extraLikes || 0
    }, { position: 'start' });
    A.persistMyPosts();
    toast('Restored to your feed');
    document.dispatchEvent(new CustomEvent('dmg:changed'));
  }
  function erase(it) {
    A.openActionSheet('Erase from DMG forever?', [
      { label: 'Erase forever', danger: true, fn: () => {
        recordHistory(it, 'ERASED', 'Artifact permanently erased by its owner.');
        db.items = db.items.filter((x) => x.id !== it.id);
        save();
        const mediaIds = [it.video && it.video.id, it.audio && it.audio.id].filter(Boolean);
        if (A.media && A.media.del) mediaIds.forEach((id) => A.media.del(id));
        toast('Erased from DMG');
        document.dispatchEvent(new CustomEvent('dmg:changed'));
      } },
      { label: 'Keep in the Graveyard', fn: () => {} }
    ]);
  }

  /* ---------- the Gate (demo archive of other people's deleted posts) ---------- */
  const GATE = [
    { who: 0, text: 'I should have said it to her face. Typing it here is easier.', ago: 3, tier: 'rare' },
    { who: 1, text: 'Who else is tired of fuel price gist? Delete after you read.', ago: 7, tier: 'common' },
    { who: 2, text: 'Our guild plan for Saturday: we hit Ikeja at 9pm, tell nobody.', ago: 26, tier: 'legendary' },
    { who: 3, text: 'lol ok good morning', ago: 30, tier: 'common' },
    { who: 4, text: 'Three years of voice notes. I was not ready to let go.', ago: 52, tier: 'legendary' }
  ];
  function gatePeople() {
    const ids = Object.keys(A.people).filter((k) => k !== 'me');
    return GATE.map((g, i) => Object.assign({}, g, { person: A.people[ids[(g.who + i) % ids.length]] }));
  }
  function agoHours(hrs) { return hrs < 24 ? hrs + 'h ago' : Math.round(hrs / 24) + 'd ago'; }

  /* ---------- artifact details and provenance ---------- */
  function formatStamp(value) {
    const date = value ? new Date(value) : null;
    return date && !Number.isNaN(date.getTime()) ? date.toLocaleString() : 'Unknown';
  }
  function artifactDetails(it) {
    const tier = TIERS[it.tier] || TIERS.common;
    A.openSheet({
      label: 'Artifact details',
      className: 'dmg-artifact-sheet',
      build(panel, api) {
        const history = Array.isArray(it.history) ? it.history : [];
        const events = history.slice().reverse();
        const mediaIds = [it.video && it.video.id, it.audio && it.audio.id].filter(Boolean);
        const detail = h('div', { class: 'sheet-body dmg-artifact-detail' });
        detail.append(
          h('div', { class: 'dmg-artifact-banner tier-' + (it.tier || 'common') },
            h('span', { class: 'dmg-artifact-symbol', 'aria-hidden': 'true', text: tier.icon }),
            h('span', { class: 'dmg-artifact-tier', text: tier.label + ' artifact' }),
            h('h3', { text: it.title || labelOf(it) })),
          h('div', { class: 'dmg-artifact-id' }, h('span', { text: 'Artifact reference' }), h('b', { text: it.artifactId || 'Legacy artifact' })),
          h('div', { class: 'dmg-artifact-facts' },
            h('div', {}, h('span', { text: 'Origin' }), h('b', { text: it.origin || it.author || 'me' })),
            h('div', {}, h('span', { text: 'Original content' }), h('b', { text: it.sourceType || 'Legacy post' })),
            h('div', {}, h('span', { text: 'Archived' }), h('b', { text: formatStamp(it.deletedAt) })),
            h('div', {}, h('span', { text: 'DMG points' }), h('b', { text: '+' + (Number(it.points) || 0) })),
            h('div', {}, h('span', { text: 'Media references' }), h('b', { text: mediaIds.length ? mediaIds.length + ' stored media item(s)' : (it.hadMedia ? 'Media preview/reference unavailable' : 'No attached media') }))),
          h('div', { class: 'dmg-artifact-provenance' }, h('h4', { text: 'Recovery & provenance history' }),
            events.length ? h('ol', { class: 'dmg-history' }, events.map((ev) => h('li', {}, h('b', { text: ev.action || 'EVENT' }), h('time', { text: formatStamp(ev.at) }), ev.note ? h('p', { text: ev.note }) : null))) : h('p', { class: 'dmg-fine', text: 'No earlier history was recorded for this legacy artifact.' })),
          h('div', { class: 'dmg-ape-status' }, h('b', { text: 'APE engineering status' }), h('p', { text: 'Unengineered prototype artifact. Puzzle assembly, Grid stability verification, GridID registration and ownership certification are not yet implemented.' })),
          h('div', { class: 'dmg-artifact-actions' },
            h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { api.close(); restore(it); } }, 'Restore to feed'),
            h('button', { type: 'button', class: 'btn dmg-erase', onclick: () => { api.close(); erase(it); } }, 'Erase permanently'))
        );
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Artifact details' }), h('p', { class: 'dmg-sub', text: 'DMG provenance record' })), detail);
      }
    });
  }

  /* ---------- DMG screen ---------- */
  let tabNow = 'mine';
  function openDMG(tab) {
    tabNow = tab || tabNow || 'mine';
    A.openSheet({
      label: 'DMG, Deleted Message Graveyard',
      className: 'dmg-sheet',
      build(panel, api) {
        const body = h('div', { class: 'dmg-body' });
        const hero = h('div', { class: 'dmg-hero' });
        const tabs = h('div', { class: 'dmg-tabs', role: 'tablist' });
        function paintHero() {
          const r = rankOf(db.points), n = nextRank(db.points);
          const pct = n ? Math.round(((db.points - r.min) / (n.min - r.min)) * 100) : 100;
          const pw = db.power ? POWERS[db.power] : null;
          hero.replaceChildren(
            h('div', { class: 'dmg-hero-top' },
              h('span', { class: 'dmg-rank-ico', 'aria-hidden': 'true', text: r.icon }),
              h('div', { class: 'dmg-hero-main' }, h('span', { class: 'dmg-rank-name', text: r.n }), h('span', { class: 'dmg-rank-note', text: r.note })),
              h('div', { class: 'dmg-pts' }, h('b', { text: db.points.toLocaleString() }), h('span', { text: 'DMG pts' }))),
            h('div', { class: 'dmg-bar', role: 'progressbar', 'aria-valuenow': String(pct), 'aria-valuemin': '0', 'aria-valuemax': '100' }, h('i', { style: 'width:' + pct + '%' })),
            h('div', { class: 'dmg-hero-foot' },
              h('span', { text: n ? (n.min - db.points) + ' pts to ' + n.icon + ' ' + n.n : 'Top rank reached' }),
              h('button', { type: 'button', class: 'dmg-power', title: 'Switch power (testing)', onclick: () => { api.close(); setTimeout(() => A.openPowerSwitch && A.openPowerSwitch(), 120); } }, (pw ? pw.icon + ' ' + db.power : '🧍 Mortal') + ' ▾')));
        }
        function paintTabs() {
          const defs = [['mine', 'My graveyard', db.items.length], ['gate', 'The Gate', 0], ['arts', 'Artifacts', 0], ['privacy', 'Privacy', 0]];
          tabs.replaceChildren(...defs.map(([k, label, n]) => h('button', {
            type: 'button', role: 'tab', class: 'dmg-tab' + (tabNow === k ? ' on' : ''), 'aria-selected': String(tabNow === k),
            onclick: () => { tabNow = k; paintAll(); }
          }, label + (n ? ' ' + n : ''), k === 'gate' && !gateOpen() ? h('span', { class: 'dmg-lock', 'aria-hidden': 'true', text: ' 🔒' }) : null)));
        }
        function mineTab() {
          if (!db.items.length) {
            return h('div', { class: 'dmg-empty' },
              h('span', { class: 'dmg-empty-ico', 'aria-hidden': 'true', text: '🪦' }),
              h('b', { text: 'Nothing buried yet' }),
              h('p', { text: 'Delete one of your posts and choose DMG-delete. It will rest here, and you will earn DMG Points.' }));
          }
          return h('div', { class: 'dmg-list' }, db.items.map((it) => {
            const t = TIERS[it.tier];
            return h('article', { class: 'dmg-item tier-' + it.tier },
              it.images && it.images[0] ? h('img', { class: 'dmg-thumb', src: it.images[0], alt: '' }) : null,
              h('div', { class: 'dmg-item-main' },
                h('p', { class: 'dmg-item-text', text: labelOf(it) }),
                h('div', { class: 'dmg-item-meta' },
                  h('span', { class: 'dmg-badge', text: t.icon + ' ' + t.label + ' artifact' }),
                  h('span', { text: 'Deleted ' + A.ago(new Date(it.deletedAt)) }),
                  h('span', { text: '+' + it.points + ' pts' })),
                h('div', { class: 'dmg-item-acts' },
                  h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: () => { restore(it); paintAll(); } }, 'Restore'),
                  h('button', { type: 'button', class: 'btn btn-small dmg-erase', onclick: () => erase(it) }, 'Erase forever'),
                  h('button', { type: 'button', class: 'btn btn-small dmg-detail', onclick: () => artifactDetails(it) }, 'Details'))));
          }));
        }
        function gateTab() {
          const items = gatePeople();
          const open = gateOpen();
          const wrap = h('div', { class: 'dmg-gate' });
          wrap.append(h('p', { class: 'dmg-gate-note', text: open
            ? 'The Gate is open. These fictional sample entries represent a future consent-based public archive.'
            : 'The Gate is sealed. Become a Reaper (500 DMG pts) or be a Necromancer to open it. You have ' + db.peeks + ' free Necro Peek.' }));
          items.forEach((g, i) => {
            const seen = open || db.opened[i];
            const t = TIERS[g.tier];
            const btn = !seen ? h('button', { type: 'button', class: 'btn btn-small btn-primary dmg-peek', disabled: !open && db.peeks < 1,
              onclick: () => { if (!open) { db.peeks -= 1; } db.opened[i] = true; save(); paintAll(); } }, open ? 'Reveal' : (db.peeks > 0 ? '👁️ Use free Peek' : 'No Peeks left')) : null;
            wrap.append(h('article', { class: 'dmg-item gate tier-' + g.tier },
              A.avatar ? A.avatar(g.person, 'avatar-md') : null,
              h('div', { class: 'dmg-item-main' },
                h('div', { class: 'dmg-item-meta first' }, h('b', { text: g.person.name }), h('span', { text: '@' + g.person.handle + ' · deleted ' + agoHours(g.ago) })),
                h('p', { class: 'dmg-item-text' + (seen ? '' : ' blur'), text: g.text }),
                h('div', { class: 'dmg-item-meta' }, h('span', { class: 'dmg-badge', text: t.icon + ' ' + t.label }), btn))));
          });
          wrap.append(h('p', { class: 'dmg-fine', text: 'Fictional sample content only. These entries are not real users’ deleted posts. A production Gate must show only individually approved public-archive items. Private chats are not displayed here.' }));
          return wrap;
        }
        function artsTab() {
          const count = { common: 0, rare: 0, legendary: 0 };
          db.items.forEach((it) => { if (Object.prototype.hasOwnProperty.call(count, it.tier)) count[it.tier] += 1; else count.common += 1; });
          const wrap = h('div', { class: 'dmg-arts' },
            h('div', { class: 'dmg-tiles' }, Object.keys(TIERS).map((k) => h('div', { class: 'dmg-tile tier-' + k },
              h('span', { class: 'dmg-tile-ico', 'aria-hidden': 'true', text: TIERS[k].icon }),
              h('b', { text: String(count[k]) }),
              h('span', { text: TIERS[k].unit + (count[k] === 1 ? '' : 's') }),
              h('small', { text: TIERS[k].layer })))),
            h('p', { class: 'dmg-fine', text: 'Select an artifact to inspect its reference, origin, content type, archive date and recorded lifecycle events. These are prototype records, not verified Grid ownership.' }));
          if (!db.items.length) wrap.append(h('div', { class: 'dmg-empty' }, h('b', { text: 'No active artifacts' }), h('p', { text: 'DMG-delete a post to create its prototype artifact record.' })));
          else wrap.append(h('div', { class: 'dmg-artifact-list' }, db.items.map((it) => {
            const tier = TIERS[it.tier] || TIERS.common;
            return h('button', { type: 'button', class: 'dmg-artifact-row tier-' + (it.tier || 'common'), onclick: () => artifactDetails(it) },
              h('span', { class: 'dmg-artifact-row-icon', 'aria-hidden': 'true', text: tier.icon }),
              h('span', { class: 'dmg-artifact-row-copy' }, h('b', { text: it.title || labelOf(it) }), h('small', { text: (it.artifactId || 'Legacy artifact') + ' · ' + tier.label + ' · ' + formatStamp(it.deletedAt) })),
              h('span', { class: 'dmg-artifact-row-arrow', 'aria-hidden': 'true', text: '›' }));
          })));
          if (db.history.length) wrap.append(h('section', { class: 'dmg-activity-history' },
            h('h4', { text: 'Recent DMG activity' }),
            h('ol', { class: 'dmg-history' }, db.history.slice(0, 12).map((ev) => h('li', {},
              h('b', { text: ev.action || 'EVENT' }),
              h('time', { text: formatStamp(ev.at) }),
              h('small', { text: ev.artifactId || 'DMG record' }),
              ev.note ? h('p', { text: ev.note }) : null)))));
          wrap.append(h('button', { type: 'button', class: 'btn btn-primary dmg-lab', disabled: true }, '🧪 APE Lab · coming soon'));
          return wrap;
        }
        function privacyTab() {
          const wrap = h('section', { class: 'dmg-privacy' });
          const state = h('span', { class: 'dmg-privacy-state' }, db.publicArchiveConsent ? 'Demo preference: opted in' : 'Demo preference: private');
          const toggle = h('button', { type: 'button', class: 'dmg-consent-toggle' + (db.publicArchiveConsent ? ' on' : ''), role: 'switch', 'aria-checked': String(db.publicArchiveConsent), onclick: () => {
            db.publicArchiveConsent = !db.publicArchiveConsent; save(); paintAll();
          } }, db.publicArchiveConsent ? 'On' : 'Off');
          wrap.append(
            h('div', { class: 'dmg-privacy-hero' }, h('span', { class: 'dmg-privacy-icon', 'aria-hidden': 'true', text: '🛡️' }), h('h3', { text: 'Your past. Your choice.' }), h('p', { text: 'Control whether you would allow eligible DMG content to be considered for a future public archive.' })),
            h('div', { class: 'dmg-consent-row' }, h('div', { class: 'dmg-consent-copy' }, h('b', { text: 'Allow public archive access' }), h('span', { text: 'This is a local prototype preference. It does not publish or expose any of your content.' }), state), toggle),
            h('div', { class: 'dmg-privacy-note' }, h('b', { text: 'Important privacy boundary' }), h('p', { text: 'Private chats must not appear in The Gate. A production version needs separate, explicit consent for each eligible item, a clear withdrawal process, and server-side access controls. This demo does not implement public sharing.' })),
            h('button', { type: 'button', class: 'btn btn-small dmg-privacy-reset', onclick: () => { db.publicArchiveConsent = false; save(); paintAll(); } }, 'Keep my archive private'));
          return wrap;
        }
        function paintAll() {
          paintHero(); paintTabs();
          body.replaceChildren(tabNow === 'gate' ? gateTab() : tabNow === 'arts' ? artsTab() : tabNow === 'privacy' ? privacyTab() : mineTab());
        }
        paintAll();
        panel.append(
          h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: '💀 DMG' }), h('p', { class: 'dmg-sub', text: 'Deleted Message Graveyard · delete no mean gone' })),
          h('div', { class: 'sheet-body' }, hero, tabs, body));
      }
    });
  }
  A.openDMG = openDMG;
  A.revealPower = () => { A._obForce = true; try { revealPower(); } finally { A._obForce = false; } };
  A.dmgInfo = { db, RANKS, TIERS, rankOf, nextRank, labelOf };

  /* ---------- entry points: feed chip, menu row, strap ---------- */
  A.menuExtras.unshift({ label: '💀 DMG Graveyard', count: () => db.items.length, fn: () => openDMG('mine') });

  const row = document.querySelector('.tool-row');
  if (row) row.prepend(h('button', { type: 'button', class: 'tool-chip dmg-chip', onclick: () => openDMG('mine') }, h('span', { 'aria-hidden': 'true', text: '💀' }), ' DMG'));

  const tools = document.querySelector('.feed-tools');
  if (tools && !db.opened.strapGone) {
    const strap = h('div', { class: 'dmg-strap' },
      h('span', { class: 'dmg-strap-ico', 'aria-hidden': 'true', text: '💀' }),
      h('span', { class: 'dmg-strap-text' }, h('b', { text: 'Delete no mean gone.' }), ' DMG-delete a post and it rests in the Graveyard, or use OD to erase it for good.'),
      h('button', { type: 'button', class: 'dmg-strap-x', 'aria-label': 'Hide this tip', onclick: () => { strap.remove(); db.opened.strapGone = true; save(); } }, '×'));
    tools.prepend(strap);
  }

  /* ---------- random power reveal ---------- */
  function revealPower() {
    if (db.power || document.querySelector('.auth-screen') || !store.get('session', null)) return;
    if (!A._obForce && A.onboardPending && A.onboardPending()) return;
    const names = Object.keys(POWERS);
    A.dmgPower.set(names[Math.floor(Math.random() * names.length)]);
    A.openSheet({
      label: 'Your power',
      className: 'dmg-power-sheet',
      build(panel, api) {
        const pw = POWERS[db.power];
        panel.append(h('div', { class: 'sheet-body dmg-reveal' },
          h('p', { class: 'dmg-reveal-kicker', text: 'Hender has chosen your power' }),
          h('div', { class: 'dmg-reveal-ico', 'aria-hidden': 'true', text: pw.icon }),
          h('h2', { class: 'dmg-reveal-name', text: 'You are a ' + db.power }),
          h('p', { class: 'dmg-reveal-blurb', text: pw.blurb }),
          h('p', { class: 'dmg-reveal-gift', text: 'Welcome gift: 1 free Necro Peek 👁️' }),
          h('button', { type: 'button', class: 'btn btn-primary dmg-reveal-go', onclick: api.close }, 'Claim my power')));
      }
    });
  }
  const later = () => setTimeout(revealPower, 700);
  document.addEventListener('session:start', later);
  document.addEventListener('app:loaded', later);
  if (document.documentElement.classList.contains('loaded')) later();
})();
