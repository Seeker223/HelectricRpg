/* Feed recommendation cards: People you may know, Friend requests, Communities (groups & pages). */
(() => {
  'use strict';
  const A = window.NeedApp; if (!A) return;
  const { h, store, toast, people, avatar } = A;
  const hash = (s) => s.split('').reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 11);
  const dismissed = store.get('recDismissed', {});
  const friends = store.get('friends', {});
  const reqState = store.get('friendReqs', {});
  const note = (n, k) => n + ' ' + k + (n === 1 ? '' : 's');
  const fmtN = (n) => n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'K' : String(n);
  const others = () => Object.values(people).filter((p) => p.id !== 'me' && !A.isBlocked(p.id));
  const saveD = () => store.set('recDismissed', dismissed);
  const head = (title, sub, more) => h('div', { class: 'rec-head' }, h('div', {}, h('strong', { text: title }), sub ? h('span', { class: 'rec-sub', text: sub }) : null), more ? h('button', { type: 'button', class: 'rec-more', onclick: more.fn }, more.label) : null);
  const followBtn = (p, rerender) => {
    const on = !!A.follows[p.id];
    return h('button', { type: 'button', class: 'btn btn-small rec-btn ' + (on ? 'rec-ghost' : 'btn-primary'), onclick: (e) => {
      e.stopPropagation(); if (A.follows[p.id]) delete A.follows[p.id]; else A.follows[p.id] = true;
      store.set('follows', A.follows); document.dispatchEvent(new CustomEvent('follow:change', { detail: { id: p.id } }));
      toast(A.follows[p.id] ? 'Following ' + p.name : 'Unfollowed ' + p.name); rerender();
    } }, on ? 'Following' : 'Follow');
  };
  const dot = (p) => (hash(p.id) % 3 !== 1 ? h('i', { class: 'rec-on', 'aria-label': 'Online' }) : null);

  /* --- People you may know: two-column cards (cover, overlapping avatar, headline, mutuals, Follow -> Pending) --- */
  const HEADLINES = ['Student at UNILAG | Writer', 'Product designer | Lagos', 'Frontend developer | React and Next.js', 'Photographer and filmmaker', 'Founder, small business owner', 'Musician | Afrobeats producer', 'Fitness coach | Abuja', 'Medical student | Ibadan', 'Marketing and brand strategy', 'Content creator | Comedy'];
  const COVERS = [['#cfd8dc', '#90a4ae'], ['#d7ccc8', '#a1887f'], ['#c8e6c9', '#81c784'], ['#e1bee7', '#ba68c8'], ['#ffe0b2', '#ffb74d'], ['#b3e5fc', '#4fc3f7']];
  const pending = store.get('followPending', {});
  let shown = 6;
  function peopleCard() {
    const card = h('section', { class: 'rec-card', 'data-rec': 'people' });
    const paint = () => {
      const all = others().filter((p) => !dismissed['u' + p.id] && !friends[p.id] && !A.follows[p.id] || pending[p.id]);
      const list = all.slice(0, shown);
      if (!list.length) { card.hidden = true; return; } card.hidden = false;
      card.replaceChildren(head('People you may know', 'Based on your community and mutual friends'),
        h('div', { class: 'rec-grid' }, ...list.map((p) => {
          const c = COVERS[hash(p.id) % COVERS.length]; const mut = 2 + (hash(p.id) % 14); const friend = others()[hash(p.id + 'm') % others().length];
          const on = pending[p.id];
          return h('div', { class: 'rec-pcard' },
            h('div', { class: 'rec-pcover', style: 'background:linear-gradient(135deg,' + c[0] + ',' + c[1] + ')' }),
            h('button', { type: 'button', class: 'rec-x', 'aria-label': 'Dismiss', onclick: () => { dismissed['u' + p.id] = 1; saveD(); paint(); } }, '✕'),
            h('button', { type: 'button', class: 'rec-av rec-pav', onclick: () => A.openProfile(p.id) }, avatar(p, 'rec-avatar')),
            h('strong', { class: 'rec-name', text: p.name }),
            h('span', { class: 'rec-headline', text: HEADLINES[hash(p.id + 'h') % HEADLINES.length] }),
            h('div', { class: 'rec-mutrow' }, h('span', { class: 'rec-mutav' }, avatar(friend, 'rec-avatar')), h('span', { text: friend.name.split(' ')[0] + ' and ' + (mut - 1) + ' other mutual friends' })),
            h('button', { type: 'button', class: 'rec-follow' + (on ? ' pend' : ''), onclick: () => {
              if (pending[p.id]) { delete pending[p.id]; store.set('followPending', pending); paint(); return; }
              pending[p.id] = 1; store.set('followPending', pending); toast('Request sent to ' + p.name); paint();
              setTimeout(() => { if (!pending[p.id]) return; delete pending[p.id]; A.follows[p.id] = true; store.set('follows', A.follows); store.set('followPending', pending); document.dispatchEvent(new CustomEvent('follow:change', { detail: { id: p.id } })); toast(p.name + ' accepted. You now follow them.'); paint(); }, 7000 + (hash(p.id) % 6000));
            } }, on ? 'Pending' : 'Follow'));
        })),
        all.length > shown ? h('button', { type: 'button', class: 'rec-seemore', onclick: () => { shown += 6; paint(); } }, 'Show more') : null);
    };
    card.paint = paint; paint(); return card;
  }

  /* --- Friend requests --- */
  function requestsCard() {
    const card = h('section', { class: 'rec-card', 'data-rec': 'friends' });
    const paint = () => {
      const pool = others().filter((p) => !friends[p.id] && !reqState[p.id]).slice(-4);
      const reqs = pool.slice(0, 3);
      const faces = others().filter((p) => friends[p.id] || A.follows[p.id]).slice(0, 5);
      if (!reqs.length && !faces.length) { card.hidden = true; return; } card.hidden = false;
      card.replaceChildren(...[head('Friend requests', reqs.length ? note(reqs.length, 'new request') : 'You are all caught up'),
        ...reqs.map((p) => h('div', { class: 'rec-row' },
          h('button', { type: 'button', class: 'rec-av rec-av-sm', onclick: () => A.openProfile(p.id) }, avatar(p, 'rec-avatar'), dot(p)),
          h('div', { class: 'rec-info' }, h('strong', { text: p.name }), h('span', { class: 'rec-sub', text: note(1 + (hash(p.id) % 12), 'mutual friend') + ' · ' + (3 + hash(p.id) % 20) + 'h' })),
          h('button', { type: 'button', class: 'btn btn-small btn-primary rec-btn', onclick: () => { friends[p.id] = true; store.set('friends', friends); reqState[p.id] = 'ok'; store.set('friendReqs', reqState); if (!A.follows[p.id]) { A.follows[p.id] = true; store.set('follows', A.follows); document.dispatchEvent(new CustomEvent('follow:change', { detail: { id: p.id } })); } toast('You and ' + p.name + ' are now friends'); A.notify && A.notify('friend', p.id, 'is now your friend. Say hi 👋', ['chat', p.id], 2500); paint(); } }, 'Accept'),
          h('button', { type: 'button', class: 'btn btn-small rec-ghost rec-btn', onclick: () => { reqState[p.id] = 'no'; store.set('friendReqs', reqState); paint(); } }, 'Delete'))),
        faces.length ? h('div', { class: 'rec-friends' }, h('div', { class: 'rec-faces' }, ...faces.map((p) => h('button', { type: 'button', class: 'rec-av rec-av-xs', 'aria-label': p.name, onclick: () => A.openProfile(p.id) }, avatar(p, 'rec-avatar'), dot(p)))), h('span', { class: 'rec-sub', text: note(faces.length, 'friend') + ' · tap to catch up' })) : null].flat().filter(Boolean));
    };
    card.paint = paint; paint(); return card;
  }

  /* --- Communities (groups & pages) --- */
  function communityCard() {
    const card = h('section', { class: 'rec-card', 'data-rec': 'communities' });
    const paint = () => {
      const D = A.recData; if (!D) { card.hidden = true; return; }
      const gs = D.GROUPS.filter((g) => !D.gState[g.id]).slice(0, 3).map((g) => ({ k: 'g', g }));
      const ps = D.PAGES.filter((g) => !D.pState[g.id]).slice(0, 3).map((g) => ({ k: 'p', g }));
      const items = []; for (let i = 0; i < 3; i++) { if (gs[i]) items.push(gs[i]); if (ps[i]) items.push(ps[i]); }
      if (!items.length) { card.hidden = true; return; } card.hidden = false;
      card.replaceChildren(head('Communities for you', 'Groups and pages popular near you', { label: 'See all', fn: () => A.openGroups && A.openGroups() }),
        h('div', { class: 'rec-scroll' }, ...items.map(({ k, g }) => h('div', { class: 'rec-comm' },
          h('button', { type: 'button', class: 'rec-cover', style: 'background:linear-gradient(135deg,' + g.c1 + ',' + g.c2 + ')', onclick: () => (k === 'g' ? D.openGroup(g) : D.openPage(g)) }, h('span', { text: g.emoji })),
          h('strong', { class: 'rec-name', text: g.name }),
          h('span', { class: 'rec-sub', text: (k === 'g' ? 'Group · ' + fmtN(g.members) + ' members' : g.cat + ' · ' + fmtN(g.likes) + ' followers') }),
          h('button', { type: 'button', class: 'btn btn-small btn-primary rec-btn', onclick: () => { if (k === 'g') { D.gState[g.id] = 'member'; D.gSave(); toast('Joined ' + g.name); } else { D.pState[g.id] = 'follow'; D.pSave(); toast('Following ' + g.name); } paint(); } }, k === 'g' ? (g.priv ? 'Request' : 'Join') : 'Follow')))));
    };
    card.paint = paint; paint(); return card;
  }

  const cards = [peopleCard(), requestsCard(), communityCard()];
  function place() {
    const feed = document.querySelector('.feed'); if (!feed) return;
    const posts = Array.from(feed.children).filter((el) => el.classList.contains('Post') && !el.hidden);
    const slots = [1, 3, 5];
    cards.forEach((c, i) => {
      const anchor = posts[Math.min(slots[i], posts.length - 1)]; if (!anchor) return;
      if (c.previousElementSibling !== anchor) anchor.after(c);
    });
  }
  const refresh = () => { cards.forEach((c) => c.paint()); place(); };
  ['feed:refilter', 'post:added', 'post:removed', 'blocked:change'].forEach((t) => document.addEventListener(t, () => setTimeout(place, 0)));
  document.addEventListener('follow:change', () => setTimeout(() => cards.forEach((c) => c.paint()), 0));
  place(); setTimeout(place, 600); setTimeout(refresh, 1500);
})();
