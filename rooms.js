/*
 * Rolling rooms: live (simulated) group rooms where members sit in a ring.
 * When someone speaks their circle pulses and the ring rolls them to the top.
 * Custom rooms are saved on this device ("need.rooms").
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A) return;
  const { h, store, toast, people } = A;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const tiles = () => Object.keys(people).filter((id) => /^t\d+$/.test(id) && !A.isBlocked(id));

  const SEED = [
    { id: 'r1', emoji: '🌙', name: 'Late Night Builders', topic: 'Shipping side projects after hours', members: ['t1', 't4', 't7', 't9', 't12', 't15', 't18'], lines: ['Just pushed a fix, finally.', 'Anyone else debugging at this hour?', 'Coffee number four. Worth it.', 'What are you all building this week?', 'Small wins count. I got my layout working.', 'Ship it ugly, then polish.', 'That bug was a missing semicolon. Of course.'] },
    { id: 'r2', emoji: '☀️', name: 'Morning Hustle', topic: 'Plans, goals and good energy', members: ['t0', 't2', 't5', 't8', 't11', 't14', 't17'], lines: ['Good morning everyone!', 'My goal today: three deep work hours.', 'Who is up for a walk before work?', 'Write your top three tasks, then start.', 'Drink water first. Trust me.', 'Wins from yesterday? Share one.', 'Proud of this community already.'] },
    { id: 'r3', emoji: '🎵', name: 'Music Corner', topic: 'What is on repeat right now', members: ['t3', 't6', 't10', 't13', 't16', 't19'], lines: ['This song has been on repeat all day.', 'Afrobeats or amapiano, pick one.', 'Drop your best playlist.', 'Old school is underrated.', 'Instrumentals help me focus.', 'That bassline though!', 'Live shows are back, who is going?'] },
    { id: 'r4', emoji: '💻', name: 'Tech Talk', topic: 'Tools, code and the future of work', members: ['t1', 't2', 't6', 't9', 't13', 't16', 't18', 't19'], lines: ['Vanilla JS is more capable than people think.', 'Do you prefer dark or light mode when coding?', 'Offline-first apps deserve more love.', 'Accessibility is not optional.', 'What is one tool you could not live without?', 'Keep it simple. Complexity is expensive.', 'Documentation saves future you.'] }
  ];
  const GENERIC = ['Interesting point!', 'I agree with that.', 'Haha, true.', 'Tell us more.', 'Good vibes in here.', 'Welcome to anyone just joining!', 'Learning a lot just listening.', 'Never thought of it that way.'];
  const REPLIES = ['Thanks for sharing that!', 'Ha, I like how you put it.', 'Same here, honestly.', 'Great point.', 'Welcome to the room!'];
  const REACTS = ['🔥', '👏', '❤️', '😂', '😮'];

  const custom = store.get('rooms', []);
  const allRooms = () => SEED.concat(custom);
  const saveCustom = () => store.set('rooms', custom);
  let current = null;

  /* ---------- room screen ---------- */
  function enterRoom(room) {
    if (current) return;
    const opener = document.activeElement;
    const members = (room.members || []).filter((id) => people[id] && !A.isBlocked(id)).slice(0, 7);
    const ring = [A.people.me.id].concat(members);
    let rot = 0; let timer = 0; let alive = true;
    current = room.id;
    if (A.award) A.award(3, 'Joined a room', 'rooms');

    const stage = h('div', { class: 'room-stage' });
    const slots = ring.map((id, i) => {
      const a = (360 / ring.length) * i;
      const p = people[id];
      const av = h('div', { class: 'room-av', title: p.name }, h('img', { src: p.avatar, alt: p.name, draggable: 'false' }), h('span', { class: 'room-name', text: id === 'me' ? 'You' : p.name.split(' ')[0] }));
      const slot = h('div', { class: 'room-slot', style: '--a:' + a + 'deg' }, av);
      return { id, a, slot, av };
    });
    const ringEl = h('div', { class: 'room-ring' }, slots.map((s) => s.slot));
    const centre = h('div', { class: 'room-centre' }, h('strong', { text: room.emoji + ' ' + room.name }), h('span', { text: ring.length + ' in the room' }));
    stage.append(ringEl, centre);

    const log = h('div', { class: 'room-log', 'aria-live': 'polite' });
    const input = h('input', { type: 'text', class: 'comment-input', placeholder: 'Say something to the room…', maxlength: '300', 'aria-label': 'Message the room', enterkeyhint: 'send' });
    const send = h('button', { type: 'submit', class: 'btn btn-primary btn-send', disabled: true }, 'Send');
    input.addEventListener('input', () => { send.disabled = !input.value.trim(); });
    const form = h('form', { class: 'comment-form room-form', autocomplete: 'off' }, input, send);
    const reacts = h('div', { class: 'room-reacts' }, REACTS.map((e) => h('button', { type: 'button', class: 'react-btn', 'aria-label': 'React ' + e, onclick: () => float(e, 'me') }, e)));
    const leave = h('button', { type: 'button', class: 'search-back', 'aria-label': 'Leave room' }, '←');
    const screen = h('div', { class: 'room-screen', role: 'dialog', 'aria-modal': 'true', 'aria-label': room.name },
      h('div', { class: 'search-bar' }, leave, h('div', { class: 'room-head' }, h('h2', { class: 'orbit-title', text: room.name }), h('span', { class: 'room-topic', text: room.topic || '' }))),
      stage, log, reacts, form);
    screen.style.zIndex = '2600';
    document.body.append(screen);
    requestAnimationFrame(() => requestAnimationFrame(() => { screen.classList.add('open'); input.focus({ preventScroll: true }); }));

    function rollTo(id) {
      const s = slots.find((x) => x.id === id); if (!s) return;
      rot = -s.a; stage.style.setProperty('--rot', rot + 'deg');
      slots.forEach((x) => x.av.classList.toggle('speaking', x === s));
    }
    function float(emoji, id) {
      const s = slots.find((x) => x.id === id); if (!s) return;
      const r = s.av.getBoundingClientRect();
      const f = h('span', { class: 'float-react', 'aria-hidden': 'true', text: emoji, style: 'left:' + (r.left + r.width / 2) + 'px;top:' + r.top + 'px' });
      document.body.append(f); setTimeout(() => f.remove(), 1600);
    }
    function say(id, text) {
      const mine = id === 'me';
      const row = h('div', { class: 'room-msg' + (mine ? ' mine' : '') }, h('img', { src: people[id].avatar, alt: '', draggable: 'false' }), h('div', null, h('strong', { text: mine ? 'You' : people[id].name.split(' ')[0] }), h('span', { text })));
      log.append(row);
      while (log.children.length > 60) log.firstChild.remove();
      log.scrollTop = log.scrollHeight;
      rollTo(id);
      if (!mine && Math.random() < 0.5) setTimeout(() => alive && float(pick(REACTS), pick(ring.filter((x) => x !== id))), 500);
    }
    const lines = (room.lines && room.lines.length ? room.lines : GENERIC).concat(GENERIC);
    function chatter() {
      if (!alive) return;
      if (!document.hidden) say(pick(members), pick(lines));
      timer = setTimeout(chatter, 2600 + Math.random() * 3400);
    }
    say(pick(members), 'Welcome to ' + room.name + '! ' + (room.topic || ''));
    timer = setTimeout(chatter, 2500);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const t = input.value.trim(); if (!t) return;
      input.value = ''; send.disabled = true;
      say('me', t);
      if (A.award) A.award(1, 'Room message', 'roomMsgs');
      setTimeout(() => alive && say(pick(members), pick(REPLIES)), 1500 + Math.random() * 1500);
    });

    function end() {
      alive = false; clearTimeout(timer); current = null;
      window.removeEventListener('keydown', onKey);
      screen.classList.remove('open'); setTimeout(() => screen.remove(), 250);
      if (opener && opener.focus) try { opener.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
    }
    const onKey = (e) => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('.sheet-backdrop')) { e.preventDefault(); end(); } };
    window.addEventListener('keydown', onKey);
    leave.addEventListener('click', end);
    stage.addEventListener('click', (e) => {
      const av = e.target.closest('.room-av'); if (!av) return;
      const s = slots.find((x) => x.av === av);
      if (s && s.id !== 'me') A.openProfile(s.id);
    });
  }

  /* ---------- create room ---------- */
  function openCreate() {
    A.openSheet({
      label: 'Create a room',
      className: 'action-sheet',
      build(panel, api) {
        const EM = ['🎙️', '💬', '🎮', '🍕', '📚', '⚽'];
        let emoji = EM[0];
        const name = h('input', { type: 'text', class: 'text-input', maxlength: '30', placeholder: 'Room name', 'aria-label': 'Room name', 'data-autofocus': '' });
        const topic = h('input', { type: 'text', class: 'text-input', maxlength: '60', placeholder: 'What is it about?', 'aria-label': 'Room topic' });
        const em = h('div', { class: 'chips' }, EM.map((e) => h('button', { type: 'button', class: 'chip' + (e === emoji ? ' on' : ''), onclick: (ev) => { emoji = e; em.querySelectorAll('.chip').forEach((b) => b.classList.toggle('on', b === ev.currentTarget)); } }, e)));
        const go = h('button', { type: 'button', class: 'btn btn-primary', disabled: true }, 'Create and enter');
        name.addEventListener('input', () => { go.disabled = !name.value.trim(); });
        go.addEventListener('click', () => {
          const pool = tiles().sort(() => Math.random() - 0.5).slice(0, 6);
          const room = { id: 'rc' + Date.now().toString(36), emoji, name: name.value.trim(), topic: topic.value.trim(), members: pool, lines: [], mine: true };
          custom.push(room); saveCustom(); api.close();
          if (A.award) A.award(10, 'Room created', 'roomsMade');
          setTimeout(() => { A.closeAllSheets(); enterRoom(room); }, 100);
        });
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Create a room' })),
          h('div', { class: 'sheet-body' }, name, h('div', { style: 'height:.5rem' }), topic, h('div', { style: 'height:.6rem' }), em, h('div', { style: 'height:.8rem' }), go));
      }
    });
  }

  /* ---------- room list ---------- */
  function openRooms() {
    A.openSheet({
      label: 'Rolling rooms',
      className: 'saved-sheet',
      build(panel, api) {
        const list = h('div', { class: 'saved-list' });
        const live = {};
        allRooms().forEach((r) => { live[r.id] = 3 + Math.floor(Math.random() * 40); });
        list.replaceChildren(...allRooms().map((r) => h('div', { class: 'saved-row' },
          h('button', { type: 'button', class: 'saved-open', onclick: () => { api.close(); setTimeout(() => enterRoom(r), 80); } },
            h('span', { class: 'col-emoji', text: r.emoji }),
            h('span', { class: 'saved-main' }, h('strong', { text: r.name }), h('span', { class: 'saved-text', text: r.topic || 'Open chat' }),
              h('span', { class: 'profile-post-time' }, h('i', { class: 'live-dot' }), ' ' + live[r.id] + ' listening')),
            h('span', { class: 'link-btn', text: 'Join' })),
          r.mine ? h('button', { type: 'button', class: 'saved-remove', 'aria-label': 'Delete room', onclick: () => { custom.splice(custom.indexOf(r), 1); saveCustom(); api.close(); setTimeout(openRooms, 80); } }, '×') : null)));
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Rolling rooms' })),
          h('div', { class: 'sheet-body' }, h('div', { class: 'inbox-top' }, h('button', { type: 'button', class: 'btn btn-primary btn-small', onclick: openCreate }, '+ New room')), list));
      }
    });
  }
  A.openRooms = openRooms;
  A.menuExtras.push({ label: '🎙️ Rolling rooms', fn: openRooms });
  const row = document.querySelector('.tool-row');
  if (row) row.insertBefore(h('button', { type: 'button', class: 'tool-chip', onclick: openRooms }, h('span', { 'aria-hidden': 'true', text: '🎙️' }), ' Rooms'), row.children[2] || null);
})();
