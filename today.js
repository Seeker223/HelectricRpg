/*
 * Today: a home-screen style dashboard. Streak and level, Daily Roll, unseen statuses,
 * what is opening soon, your polls, unread counts and a busy room, all in one sheet.
 * Opens from the Today chip, the profile menu, or the "Today" app shortcut (?today=1).
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A) return;
  const { h, people, posts } = A;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  const greet = () => { const hr = new Date().getHours(); return hr < 5 ? 'Still up' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'; };
  const bellCount = () => { const el = document.querySelector('[data-nav="notifications"]'); const m = el && /(\d+) unread/.exec(el.getAttribute('alt') || ''); return m ? Number(m[1]) : 0; };
  const left = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); const d = Math.floor(s / 86400), hh = Math.floor((s % 86400) / 3600), mm = Math.floor((s % 3600) / 60); return d ? d + 'd ' + hh + 'h' : hh ? hh + 'h ' + mm + 'm' : mm + ':' + String(s % 60).padStart(2, '0'); };
  const BUSY = [['🌙', 'Late Night Builders'], ['☀️', 'Morning Hustle'], ['🎵', 'Music Corner'], ['💻', 'Tech Talk']];
  let busy = null;

  function openToday() {
    A.openSheet({
      label: 'Today',
      className: 'profile-sheet today-sheet',
      build(panel, api) {
        const body = h('div', { class: 'sheet-body today-body' });
        const go = (fn) => () => { api.close(); setTimeout(fn, 80); };
        if (!busy || Date.now() - busy.at > 600000) busy = { room: pick(BUSY), n: 8 + Math.floor(Math.random() * 40), at: Date.now() };

        function card(title, ...kids) { return h('section', { class: 'today-card' }, h('h3', { text: title }), ...kids); }
        function paint() {
          const r = A.rollInfo ? A.rollInfo() : null;
          const me = people.me;
          const now = Date.now();
          const unseen = Object.keys(A.statuses).filter((id) => id !== 'me' && people[id] && !A.isBlocked(id) && (A.statusSeen[id] || 0) < A.statuses[id].length);
          const caps = Object.values(posts).filter((p) => p.mine && p.unlockAt && p.unlockAt > now).sort((a, b) => a.unlockAt - b.unlockAt);
          const polls = Object.values(posts).filter((p) => p.mine && p.poll && new Date(p.poll.endsAt) > now);
          const unreadMsgs = A.unreadChats ? A.unreadChats() : 0;
          const notifs = bellCount();
          const cards = [];

          cards.push(h('div', { class: 'today-hero' }, A.avatar(me, 'avatar-md'),
            h('div', null, h('strong', { text: greet() + ', ' + me.name.split(' ')[0] }), h('span', { text: new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' }) }))));

          if (r) {
            const pct = r.level.next ? Math.round(((r.xp - r.level.min) / (r.level.next - r.level.min)) * 100) : 100;
            cards.push(h('div', { class: 'today-stats' },
              h('button', { type: 'button', class: 'stat-tile', onclick: go(() => A.openAchievementsLater && A.openAchievementsLater()) }, h('b', { text: '🔥 ' + r.streak }), h('span', { text: 'day streak' })),
              h('button', { type: 'button', class: 'stat-tile', onclick: go(() => A.openAchievementsLater && A.openAchievementsLater()) }, h('b', { text: '⭐ Lv ' + r.level.n }), h('span', { text: r.level.name }), h('i', { class: 'stat-bar' }, h('u', { style: 'width:' + pct + '%' }))),
              h('button', { type: 'button', class: 'stat-tile', onclick: go(() => A.openAchievementsLater && A.openAchievementsLater()) }, h('b', { text: '🏆 ' + r.badges + '/' + r.badgeTotal }), h('span', { text: 'badges' }))));
            const prompt = A.dailyPrompt ? A.dailyPrompt() : '';
            cards.push(card('Daily Roll', h('p', { class: 'today-prompt', text: prompt }),
              r.dailyDone ? h('p', { class: 'daily-done', text: '✓ Done for today. See you tomorrow!' })
                : h('button', { type: 'button', class: 'btn btn-primary btn-small', onclick: go(() => { A.store.set('draft', prompt + ' #DailyRoll '); A.openPostComposer && A.openPostComposer(false); }) }, 'Roll it (+25 XP)')));
          }

          cards.push(card('Statuses to catch up on',
            unseen.length ? h('div', { class: 'today-row' }, unseen.slice(0, 12).map((id) => h('button', { type: 'button', class: 'today-person', onclick: () => A.openStatus(id, 0) }, A.avatar(people[id], 'avatar-md'), h('span', { text: people[id].name.split(' ')[0] }))))
              : h('p', { class: 'status-note', text: 'You have seen everything. Nice.' })));

          cards.push(card('Right now',
            h('button', { type: 'button', class: 'today-line', onclick: go(() => A.openRooms && A.openRooms()) }, h('span', { text: busy.room[0] }), h('span', { class: 'today-grow' }, h('strong', { text: busy.room[1] }), h('small', { text: busy.n + ' people talking' })), h('span', { class: 'link-btn', text: 'Join' })),
            h('button', { type: 'button', class: 'today-line', onclick: go(() => A.openNotifications && A.openNotifications()) }, h('span', { text: '🔔' }), h('span', { class: 'today-grow' }, h('strong', { text: notifs ? notifs + ' new notification' + (notifs > 1 ? 's' : '') : 'No new notifications' })), h('span', { class: 'link-btn', text: 'Open' })),
            h('button', { type: 'button', class: 'today-line', onclick: go(() => A.openInbox && A.openInbox()) }, h('span', { text: '💬' }), h('span', { class: 'today-grow' }, h('strong', { text: unreadMsgs ? unreadMsgs + ' unread message' + (unreadMsgs > 1 ? 's' : '') : 'Inbox is clear' })), h('span', { class: 'link-btn', text: 'Open' }))));

          if (caps.length || polls.length) {
            cards.push(card('Yours, in progress',
              ...caps.slice(0, 3).map((p) => h('div', { class: 'today-line static' }, h('span', { text: '⏳' }), h('span', { class: 'today-grow' }, h('strong', { text: 'Capsule opens in ' + left(p.unlockAt - now), 'data-until': String(p.unlockAt) }), h('small', { text: A.postLabel(p).slice(0, 50) })))),
              ...polls.slice(0, 3).map((p) => { const t = p.poll.options.reduce((s, o) => s + o.votes, 0); return h('button', { type: 'button', class: 'today-line', onclick: go(() => A.goToPost(p.id)) }, h('span', { text: '📊' }), h('span', { class: 'today-grow' }, h('strong', { text: t + ' votes so far' }), h('small', { text: A.postLabel(p).slice(0, 50) })), h('span', { class: 'link-btn', text: 'View' })); })));
          }

          cards.push(h('div', { class: 'today-quick' },
            h('button', { type: 'button', class: 'tool-chip', onclick: go(() => A.openPostComposer && A.openPostComposer(false)) }, '✍️ Post'),
            h('button', { type: 'button', class: 'tool-chip', onclick: go(() => A.openStatusComposer && A.openStatusComposer()) }, '📸 Status'),
            h('button', { type: 'button', class: 'tool-chip', onclick: go(() => A.openOrbit && A.openOrbit()) }, '🪐 Orbit'),
            h('button', { type: 'button', class: 'tool-chip', onclick: go(() => A.openCollections && A.openCollections()) }, '🗂️ Collections')));
          body.replaceChildren(...cards);
        }
        paint();
        const tick = setInterval(() => { if (!document.contains(body)) { clearInterval(tick); return; } body.querySelectorAll('[data-until]').forEach((el) => { const u = Number(el.dataset.until); el.textContent = u > Date.now() ? 'Capsule opens in ' + left(u - Date.now()) : 'Capsule just opened'; }); }, 1000);
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Today' })), body);
      }
    });
  }
  A.openToday = openToday;
  A.menuExtras.unshift({ label: '🌤️ Today', fn: openToday });
  const row = document.querySelector('.tool-row');
  if (row) row.insertBefore(h('button', { type: 'button', class: 'tool-chip', onclick: openToday }, h('span', { 'aria-hidden': 'true', text: '🌤️' }), ' Today'), row.firstChild);
  if (/[?&]today=1/.test(location.search)) setTimeout(openToday, 900);
})();
