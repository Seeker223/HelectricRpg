/*
 * Need AI originals, built around the Offrolling idea (everyone rolls through the same circular rails):
 *   Spin       - spin the rails and land on someone new to meet
 *   Peek       - press and hold any tile for a quick look without opening the profile
 *   Orbit      - your network drawn as circles orbiting you (following / followers / community)
 *   Moods      - a 12-hour vibe that colours your ring and shows next to your posts
 *   Capsules   - posts that stay sealed and open by themselves at a time you choose
 *   Polls      - ask the community, results roll in live
 *   Roll Score - XP, levels, daily streak, a Daily Roll prompt and badges
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A) return;
  const { h, store, toast, people, posts, follows } = A;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const feed = document.querySelector('.feed');
  const buzz = (ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (_) { /* ignore */ } };
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* ---------- confetti ---------- */
  function confetti(x, y, count) {
    if (reduce) return;
    const c = h('canvas', { 'aria-hidden': 'true' });
    c.width = innerWidth; c.height = innerHeight;
    Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', zIndex: '9800', pointerEvents: 'none' });
    document.body.append(c);
    const g = c.getContext('2d');
    const colors = ['#9b1b3f', '#ff8a00', '#ffd200', '#38ef7d', '#00c6ff', '#a18cd1'];
    const ps = Array.from({ length: count || 70 }, () => {
      const a = Math.random() * Math.PI * 2; const v = 3 + Math.random() * 7;
      return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, s: 4 + Math.random() * 5, c: pick(colors), r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4 };
    });
    const t0 = performance.now();
    (function frame(t) {
      const k = (t - t0) / 1500;
      g.clearRect(0, 0, c.width, c.height);
      ps.forEach((p) => { p.vy += 0.25; p.x += p.vx; p.y += p.vy; p.r += p.vr; g.save(); g.globalAlpha = Math.max(0, 1 - k); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.6); g.restore(); });
      if (k < 1) requestAnimationFrame(frame); else c.remove();
    })(t0);
  }
  A.confetti = confetti;

  /* ================= Roll Score: XP, levels, streaks, badges ================= */
  const LEVELS = [[0, 'Newcomer'], [50, 'Roller'], [150, 'Regular'], [350, 'Connector'], [700, 'Trendsetter'], [1200, 'Icon']];
  const levelOf = (xp) => {
    let n = 0; LEVELS.forEach(([min], i) => { if (xp >= min) n = i; });
    const next = LEVELS[n + 1];
    return { n: n + 1, name: LEVELS[n][1], min: LEVELS[n][0], next: next ? next[0] : null, nextName: next ? next[1] : null };
  };
  const BADGES = [
    ['first_post', '🌱', 'First Roll', 'Publish your first post', (r) => (r.counters.posts || 0) >= 1],
    ['storyteller', '🎬', 'Storyteller', 'Post 3 statuses', (r) => (r.counters.statuses || 0) >= 3],
    ['chatterbox', '💬', 'Chatterbox', 'Write 10 comments', (r) => (r.counters.comments || 0) >= 10],
    ['butterfly', '🦋', 'Social Butterfly', 'Follow 5 people', (r) => (r.counters.follows || 0) >= 5],
    ['pollster', '📊', 'Pollster', 'Create a poll', (r) => (r.counters.pollsCreated || 0) >= 1],
    ['voter', '🗳️', 'Voice of the People', 'Vote in 3 polls', (r) => (r.counters.votes || 0) >= 3],
    ['capsule', '⏳', 'Capsule Keeper', 'Seal a time capsule', (r) => (r.counters.capsules || 0) >= 1],
    ['explorer', '🎲', 'Explorer', 'Spin the rails 3 times', (r) => (r.counters.spins || 0) >= 3],
    ['orbiter', '🪐', 'Orbiter', 'Open your Orbit', (r) => (r.counters.orbits || 0) >= 1],
    ['vibe', '😄', 'Vibe Setter', 'Set a mood', (r) => (r.counters.moods || 0) >= 1],
    ['streak3', '🔥', 'On Fire', 'Reach a 3-day streak', (r) => r.best >= 3],
    ['streak7', '☄️', 'Unstoppable', 'Reach a 7-day streak', (r) => r.best >= 7],
    ['daily', '☀️', 'Daily Roller', 'Complete a Daily Roll', (r) => (r.counters.dailies || 0) >= 1],
    ['curator', '\ud83d\uddc2\ufe0f', 'Curator', 'Create a collection', (r) => (r.counters.collections || 0) >= 1],
    ['collector', '\ud83d\udc8e', 'Collector', 'Add 5 items to collections', (r) => (r.counters.collected || 0) >= 5],
    ['roomer', '\ud83c\udf99\ufe0f', 'Room Regular', 'Join 3 rooms', (r) => (r.counters.rooms || 0) >= 3],
    ['speaker', '\ud83d\udde3\ufe0f', 'Speaker', 'Send 5 room messages', (r) => (r.counters.roomMsgs || 0) >= 5],
    ['aipal', '\u2728', 'AI Pal', 'Ask Need AI 5 times', (r) => (r.counters.ai || 0) >= 5],
    ['owl', '🦉', 'Night Owl', 'Be active between midnight and 5am', (r) => (r.counters.owl || 0) >= 1]
  ];
  const roll = Object.assign({ xp: 0, streak: 0, best: 0, lastDay: null, badges: {}, counters: {}, log: [], daily: {}, liked: {}, followed: {} }, store.get('roll', {}));
  const dayKey = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const saveRoll = () => { store.set('roll', roll); document.dispatchEvent(new CustomEvent('roll:changed')); };

  function checkBadges() {
    BADGES.forEach(([id, emoji, name, , test]) => {
      if (roll.badges[id] || !test(roll)) return;
      roll.badges[id] = Date.now();
      setTimeout(() => { toast(emoji + ' Badge unlocked: ' + name); confetti(innerWidth / 2, innerHeight / 3, 90); buzz([30, 40, 30]); }, 400);
    });
  }
  function award(xp, reason, counter) {
    if (counter) roll.counters[counter] = (roll.counters[counter] || 0) + 1;
    const hr = new Date().getHours();
    if (hr < 5) roll.counters.owl = (roll.counters.owl || 0) + 1;
    const before = levelOf(roll.xp).n;
    roll.xp += xp;
    roll.log.unshift({ reason, xp, date: new Date().toISOString() });
    roll.log.length = Math.min(roll.log.length, 30);
    const after = levelOf(roll.xp);
    checkBadges();
    saveRoll();
    if (after.n > before) { toast('🎉 Level up! You are now ' + after.name); confetti(innerWidth / 2, innerHeight / 3, 120); buzz([40, 60, 40]); }
    else if (xp >= 5) toast('+' + xp + ' XP · ' + reason);
  }
  A.award = award;
  A.openMoodPickerLater = () => openMoodPicker();
  A.spinLater = () => spin();
  A.openAchievementsLater = () => openAchievements();
  A.rollInfo = () => ({ xp: roll.xp, streak: roll.streak, best: roll.best, badges: Object.keys(roll.badges).length, badgeTotal: BADGES.length, level: levelOf(roll.xp), dailyDone: !!roll.daily[dayKey(new Date())] });

  // daily streak
  (() => {
    const today = dayKey(new Date());
    if (roll.lastDay === today) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    roll.streak = roll.lastDay === dayKey(y) ? roll.streak + 1 : 1;
    roll.best = Math.max(roll.best, roll.streak);
    roll.lastDay = today;
    const bonus = Math.min(25, 5 * roll.streak);
    roll.xp += bonus;
    roll.log.unshift({ reason: roll.streak + '-day streak', xp: bonus, date: new Date().toISOString() });
    checkBadges(); saveRoll();
    setTimeout(() => toast('🔥 ' + roll.streak + '-day streak! +' + bonus + ' XP'), 1500);
  })();

  /* events -> XP */
  document.addEventListener('post:created', (e) => {
    const p = posts[e.detail.id]; if (!p) return;
    award(20, 'New post', 'posts');
    if (p.poll) award(10, 'Poll created', 'pollsCreated');
    if (p.unlockAt) award(10, 'Time capsule sealed', 'capsules');
    const today = dayKey(new Date());
    if (/#dailyroll/i.test(p.text) && !roll.daily[today]) { roll.daily[today] = true; award(25, 'Daily Roll', 'dailies'); renderDaily(); }
  });
  document.addEventListener('comment:added', () => award(5, 'Comment', 'comments'));
  document.addEventListener('status:posted', () => award(15, 'Status posted', 'statuses'));
  document.addEventListener('like:change', (e) => { if (e.detail.on && !roll.liked[e.detail.id]) { roll.liked[e.detail.id] = 1; award(1, 'Like', 'likes'); } });
  document.addEventListener('follow:change', (e) => { const id = e.detail && e.detail.id; if (id && follows[id] && !roll.followed[id]) { roll.followed[id] = 1; award(3, 'Follow', 'follows'); } });

  /* ---------- achievements sheet ---------- */
  function openAchievements() {
    A.openSheet({
      label: 'Achievements',
      className: 'settings-sheet',
      build(panel) {
        const body = h('div', { class: 'sheet-body ach-body' });
        function paint() {
          const lv = levelOf(roll.xp);
          const pct = lv.next ? Math.min(100, Math.round(((roll.xp - lv.min) / (lv.next - lv.min)) * 100)) : 100;
          const got = BADGES.filter((b) => roll.badges[b[0]]).length;
          body.replaceChildren(
            h('div', { class: 'ach-level' },
              h('div', { class: 'ach-ring', style: '--p:' + pct }, h('span', { text: String(lv.n) })),
              h('div', { class: 'ach-level-text' },
                h('strong', { text: 'Level ' + lv.n + ' · ' + lv.name }),
                h('span', { text: roll.xp + ' XP' + (lv.next ? ' · ' + (lv.next - roll.xp) + ' to ' + lv.nextName : ' · Max level') }),
                h('div', { class: 'ach-bar' }, h('i', { style: 'width:' + pct + '%' })))),
            h('div', { class: 'ach-streak' }, h('span', { class: 'ach-flame', text: '🔥' }), h('div', null, h('strong', { text: roll.streak + '-day streak' }), h('span', { text: 'Best: ' + roll.best + ' days. Open the app every day to keep it going.' }))),
            h('h3', { class: 'settings-h', text: 'Badges ' + got + '/' + BADGES.length }),
            h('div', { class: 'badge-grid' }, BADGES.map(([id, emoji, name, desc]) => h('div', { class: 'badge' + (roll.badges[id] ? ' got' : ''), title: desc },
              h('span', { class: 'badge-emoji', text: roll.badges[id] ? emoji : '🔒' }), h('strong', { text: name }), h('span', { text: desc })))),
            h('h3', { class: 'settings-h', text: 'Recent XP' }),
            roll.log.length ? h('ul', { class: 'xp-log' }, roll.log.slice(0, 10).map((l) => h('li', null, h('span', { text: l.reason }), h('b', { text: '+' + l.xp }), h('time', { text: A.ago(new Date(l.date)) }))))
              : h('p', { class: 'status-note', text: 'Post, comment and explore to earn XP.' }));
        }
        paint();
        const rp = () => { if (!document.contains(body)) document.removeEventListener('roll:changed', rp); else paint(); };
        document.addEventListener('roll:changed', rp);
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Achievements' })), body);
      }
    });
  }

  /* ================= Moods ================= */
  const MOODS = [
    { id: 'happy', emoji: '😄', label: 'Happy', colors: ['#ffd200', '#ff8a00'] },
    { id: 'focused', emoji: '🎯', label: 'Focused', colors: ['#00c6ff', '#0072ff'] },
    { id: 'chill', emoji: '😌', label: 'Chill', colors: ['#43e97b', '#38f9d7'] },
    { id: 'hyped', emoji: '🔥', label: 'Hyped', colors: ['#f12711', '#f5af19'] },
    { id: 'creative', emoji: '🎨', label: 'Creative', colors: ['#a18cd1', '#fbc2eb'] },
    { id: 'tired', emoji: '😴', label: 'Tired', colors: ['#757f9a', '#b8c2d4'] },
    { id: 'loved', emoji: '💖', label: 'Loved', colors: ['#ff0844', '#ffb199'] }
  ];
  const moodById = (id) => MOODS.find((m) => m.id === id);
  const seeded = {};
  Object.keys(people).filter((id) => id !== 'me').forEach((id, i) => { seeded[id] = MOODS[(i * 3 + 1) % MOODS.length]; });
  let myMood = store.get('mood', null);
  function moodFor(id) {
    if (id === 'me') return myMood && myMood.until > Date.now() ? moodById(myMood.id) : null;
    return seeded[id] || null;
  }
  A.moodFor = moodFor;
  const moodChip = (m) => h('span', { class: 'mood-chip', style: 'background:linear-gradient(135deg,' + m.colors[0] + ',' + m.colors[1] + ')' }, m.emoji + ' ' + m.label);

  function openMoodPicker() {
    A.openSheet({
      label: 'Set your mood',
      className: 'action-sheet',
      build(panel, api) {
        const cur = moodFor('me');
        const grid = h('div', { class: 'mood-grid' }, MOODS.map((m) => h('button', { type: 'button', class: 'mood-opt' + (cur && cur.id === m.id ? ' on' : ''), style: '--a:' + m.colors[0] + ';--b:' + m.colors[1],
          onclick: () => { myMood = { id: m.id, until: Date.now() + 12 * 3600 * 1000 }; store.set('mood', myMood); award(2, 'Mood set', 'moods'); document.dispatchEvent(new CustomEvent('mood:changed')); toast('Mood set: ' + m.label + ' for 12 hours'); api.close(); } },
          h('span', { class: 'mood-emoji', text: m.emoji }), h('span', { text: m.label }))));
        const clear = cur ? h('button', { type: 'button', class: 'action danger', onclick: () => { myMood = null; store.set('mood', null); document.dispatchEvent(new CustomEvent('mood:changed')); toast('Mood cleared'); api.close(); } }, 'Clear my mood') : null;
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'How are you rolling today?' })),
          h('div', { class: 'sheet-body' }, h('p', { class: 'status-note', text: 'Your mood colours your profile ring and shows next to your posts for 12 hours.' }), grid, clear));
      }
    });
  }

  A.profileExtras = (person) => {
    const bits = [];
    const m = moodFor(person.id);
    if (m) bits.push(moodChip(m));
    if (person.id === 'me') {
      const lv = levelOf(roll.xp);
      bits.push(h('button', { type: 'button', class: 'level-chip', onclick: openAchievements }, '⭐ Level ' + lv.n + ' · ' + lv.name));
      bits.push(h('button', { type: 'button', class: 'link-btn', onclick: openMoodPicker }, m ? 'Change mood' : 'Set mood'));
    } else {
      const mine = moodFor('me');
      if (m && mine && mine.id === m.id) bits.push(h('span', { class: 'vibe-match', text: '✨ Same vibe as you' }));
    }
    return bits.length ? h('div', { class: 'profile-extras' }, bits) : null;
  };
  A.menuExtras.push(
    { label: '🏆 Achievements', count: () => Object.keys(roll.badges).length, fn: openAchievements },
    { label: '🪐 My orbit', fn: () => openOrbit() },
    { label: '😄 My mood', fn: openMoodPicker });

  /* ================= Time capsules and polls (post decorations) ================= */
  const votes = store.get('pollVotes', {});
  const fmtLeft = (ms) => {
    const s = Math.max(0, Math.ceil(ms / 1000));
    const d = Math.floor(s / 86400), hh = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
    if (d) return d + 'd ' + hh + 'h';
    if (hh) return hh + 'h ' + m + 'm';
    return m + ':' + String(ss).padStart(2, '0');
  };
  const pollEnded = (p) => new Date(p.poll.endsAt).getTime() <= Date.now();

  function renderPoll(p) {
    if (!p.poll) return;
    let box = p.el.querySelector('.poll');
    if (!box) {
      box = h('div', { class: 'poll', role: 'group', 'aria-label': 'Poll' });
      const head = p.el.querySelector('.post_head');
      head.after(box);
    }
    const my = votes[p.id];
    const showResults = my !== undefined || pollEnded(p);
    const counts = p.poll.options.map((o, i) => o.votes + (my === i ? 1 : 0));
    const total = counts.reduce((a, b) => a + b, 0) || 1;
    const top = Math.max.apply(null, counts);
    box.replaceChildren(
      ...p.poll.options.map((o, i) => {
        const pct = Math.round((counts[i] / total) * 100);
        if (!showResults) return h('button', { type: 'button', class: 'poll-opt', onclick: () => vote(p, i) }, o.text);
        return h('div', { class: 'poll-res' + (counts[i] === top ? ' lead' : '') + (my === i ? ' mine' : '') },
          h('i', { style: 'width:' + pct + '%' }),
          h('span', { class: 'poll-label', text: (my === i ? '✓ ' : '') + o.text }),
          h('b', { text: pct + '%' }));
      }),
      h('p', { class: 'poll-foot', text: (total === 1 && !showResults ? '0' : total) + ' votes · ' + (pollEnded(p) ? 'Final results' : 'Ends in ' + fmtLeft(new Date(p.poll.endsAt).getTime() - Date.now())) }));
  }
  function vote(p, i) {
    if (votes[p.id] !== undefined || pollEnded(p)) return;
    votes[p.id] = i; store.set('pollVotes', votes);
    buzz(15); renderPoll(p);
    award(2, 'Voted in a poll', 'votes');
  }

  function lockPost(p) {
    if (p.el.classList.contains('capsule-locked')) return;
    p.el.classList.add('capsule-locked');
    const count = h('span', { class: 'capsule-count' });
    const seal = h('div', { class: 'capsule-seal', role: 'status' },
      h('span', { class: 'capsule-lock', 'aria-hidden': 'true', text: '🔒' }),
      h('strong', { text: 'Time capsule' }), count,
      h('span', { class: 'capsule-note', text: p.mine ? 'Sealed by you. It opens by itself.' : 'Sealed by ' + people[p.author].name + '. Come back when it opens.' }));
    p.el.insertBefore(seal, p.el.querySelector('.icon'));
    p._count = count;
  }
  function openCapsule(p) {
    p.unlockAt = null;
    if (p.mine) A.persistMyPosts();
    p.el.classList.remove('capsule-locked');
    const seal = p.el.querySelector('.capsule-seal'); if (seal) seal.remove();
    p.el.classList.add('capsule-open'); setTimeout(() => p.el.classList.remove('capsule-open'), 1500);
    if (p.measure) p.measure();
    const r = p.el.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) confetti(r.left + r.width / 2, Math.max(60, r.top + 60), 80);
    buzz([25, 40, 25]);
    toast('⏳ A time capsule just opened');
    A.pushNotification({ type: 'capsule', who: p.mine ? 'a-ai' : p.author, text: p.mine ? 'Your time capsule just opened' : 'time capsule just opened', target: ['post', p.id] });
  }

  function decoratePost(p) {
    if (!p || !p.el) return;
    const m = moodFor(p.author);
    const name = p.el.querySelector('.post_name');
    let dot = p.el.querySelector('.mood-dot');
    if (name) {
      if (m) {
        if (!dot) { dot = h('span', { class: 'mood-dot' }); name.append(dot); }
        dot.textContent = m.emoji; dot.title = people[p.author].name + ' is feeling ' + m.label.toLowerCase();
      } else if (dot) dot.remove();
    }
    if (p.poll) renderPoll(p);
    if (p.unlockAt && p.unlockAt > Date.now()) lockPost(p);
  }
  Object.values(posts).forEach(decoratePost);
  document.addEventListener('post:added', (e) => decoratePost(posts[e.detail.id]));
  document.addEventListener('mood:changed', () => Object.values(posts).forEach(decoratePost));

  // one ticker for countdowns and live poll votes
  let pollTick = 0;
  setInterval(() => {
    const now = Date.now();
    Object.values(posts).forEach((p) => {
      if (p.unlockAt) {
        if (p.unlockAt <= now) openCapsule(p);
        else if (p._count) p._count.textContent = 'Opens in ' + fmtLeft(p.unlockAt - now);
      }
      if (p.poll && !pollEnded(p) && (pollTick % 10 === 0)) renderPoll(p); // refresh "ends in"
    });
    pollTick++;
    // simulated votes on my polls
    if (pollTick % 8 === 0 && A.settings && A.settings.activity && !document.hidden) {
      Object.values(posts).filter((p) => p.mine && p.poll && !pollEnded(p) && !p.unlockAt).forEach((p) => {
        if (Math.random() < 0.7) {
          pick(p.poll.options).votes++; A.persistMyPosts(); renderPoll(p);
        }
      });
    }
  }, 1000);

  /* ---------- composer additions: poll and time capsule ---------- */
  A.composerExtras = ({ onChange, getText }) => {
    let pollOn = false; let capOn = false;
    const pollBtn = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false' }, '📊 Poll');
    const capBtn = h('button', { type: 'button', class: 'chip', 'aria-pressed': 'false' }, '⏳ Time capsule');
    const optInputs = [0, 1].map((i) => h('input', { type: 'text', class: 'text-input', maxlength: '40', placeholder: 'Option ' + (i + 1), 'aria-label': 'Poll option ' + (i + 1) }));
    const optBox = h('div', { class: 'poll-edit-opts' }, optInputs);
    const addOpt = h('button', { type: 'button', class: 'link-btn' }, '+ Add option');
    const dur = h('select', { class: 'text-input', 'aria-label': 'Poll length' }, h('option', { value: '1' }, 'Poll ends in 1 hour'), h('option', { value: '24', selected: true }, 'Poll ends in 1 day'), h('option', { value: '72' }, 'Poll ends in 3 days'));
    const pollBox = h('div', { class: 'ext-box', hidden: true }, h('p', { class: 'field-hint', text: 'Your post text is the question.' }), optBox, addOpt, dur);
    const when = h('select', { class: 'text-input', 'aria-label': 'Unlock time' },
      h('option', { value: 'min' }, 'In 1 minute (try it now)'), h('option', { value: 'hour' }, 'In 1 hour'), h('option', { value: 'tomorrow' }, 'Tomorrow at 9:00'), h('option', { value: 'custom' }, 'Pick a date and time'));
    const custom = h('input', { type: 'datetime-local', class: 'text-input', hidden: true, 'aria-label': 'Unlock date and time' });
    const capBox = h('div', { class: 'ext-box', hidden: true }, h('p', { class: 'field-hint', text: 'Your post stays sealed for everyone, including you, until the time you choose.' }), when, custom);
    const node = h('div', { class: 'ext' }, h('div', { class: 'chips' }, pollBtn, capBtn), pollBox, capBox);

    const unlockTime = () => {
      const v = when.value; const d = new Date();
      if (v === 'min') return Date.now() + 60000;
      if (v === 'hour') return Date.now() + 3600000;
      if (v === 'tomorrow') { d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d.getTime(); }
      const t = custom.value ? new Date(custom.value).getTime() : NaN; return t;
    };
    const toggle = (btn, box, on) => { btn.setAttribute('aria-pressed', String(on)); btn.classList.toggle('on', on); box.hidden = !on; };
    pollBtn.addEventListener('click', () => { pollOn = !pollOn; toggle(pollBtn, pollBox, pollOn); onChange(); });
    capBtn.addEventListener('click', () => { capOn = !capOn; toggle(capBtn, capBox, capOn); onChange(); });
    addOpt.addEventListener('click', () => {
      if (optInputs.length >= 4) return;
      const i = optInputs.length; const inp = h('input', { type: 'text', class: 'text-input', maxlength: '40', placeholder: 'Option ' + (i + 1), 'aria-label': 'Poll option ' + (i + 1) });
      inp.addEventListener('input', onChange); optInputs.push(inp); optBox.append(inp);
      if (optInputs.length >= 4) addOpt.hidden = true; inp.focus();
    });
    optInputs.forEach((i) => i.addEventListener('input', onChange));
    when.addEventListener('change', () => { custom.hidden = when.value !== 'custom'; onChange(); });
    custom.addEventListener('input', onChange);

    return {
      node,
      valid() {
        if (pollOn) { if (!getText().trim()) return false; if (optInputs.filter((i) => i.value.trim()).length < 2) return false; }
        if (capOn) { const t = unlockTime(); if (!(t > Date.now() + 20000)) return false; }
        return true;
      },
      data() {
        const out = {};
        if (pollOn) out.poll = { options: optInputs.map((i) => i.value.trim()).filter(Boolean).map((t) => ({ text: t, votes: 0 })), endsAt: new Date(Date.now() + Number(dur.value) * 3600000).toISOString() };
        if (capOn) out.unlockAt = new Date(unlockTime()).toISOString();
        return out;
      }
    };
  };

  /* ================= Spin to discover ================= */
  let spinning = false;
  function reasonsFor(id) {
    const person = people[id]; const me = people.me; const out = [];
    const m = moodFor(id); const mine = moodFor('me');
    if (m && mine && m.id === mine.id) out.push('✨ You are both feeling ' + m.label.toLowerCase() + ' today.');
    const city = (x) => (x.location || '').split(',')[0].trim().toLowerCase();
    if (city(me) && city(me) === city(person)) out.push('📍 You are both in ' + person.location.split(',')[0] + '.');
    const words = (s) => (s || '').toLowerCase().match(/[a-z]{5,}/g) || [];
    const shared = words(me.bio).filter((w) => words(person.bio).includes(w) && !['member', 'community'].includes(w));
    if (shared.length) out.push('💬 Your bios both mention “' + shared[0] + '”.');
    if (A.statuses[id] && A.statuses[id].length) out.push('🎬 Shared ' + A.statuses[id].length + ' status update' + (A.statuses[id].length > 1 ? 's' : '') + ' today.');
    if (person.followers > 3000) out.push('🌟 Popular here with ' + A.fmt(person.followers) + ' followers.');
    if (!out.length) out.push('🎲 A fresh face, picked at random from the community.');
    return out.slice(0, 4);
  }

  function openDiscovery(id) {
    const person = people[id];
    A.openSheet({
      label: 'Discovery',
      className: 'profile-sheet',
      build(panel, api) {
        const m = moodFor(id);
        const follow = h('button', { type: 'button', class: 'btn btn-primary', 'data-autofocus': '' });
        const paint = () => { const on = !!follows[id]; follow.textContent = on ? 'Following' : 'Follow'; follow.classList.toggle('btn-outline', on); follow.classList.toggle('btn-primary', !on); };
        follow.addEventListener('click', () => { if (follows[id]) delete follows[id]; else follows[id] = true; store.set('follows', follows); paint(); document.dispatchEvent(new CustomEvent('follow:change', { detail: { id } })); });
        paint();
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'You rolled…' })),
          h('div', { class: 'sheet-body profile-body' },
            A.avatar(person, 'avatar-xl'), h('h2', { class: 'profile-name', text: person.name }), h('p', { class: 'profile-handle', text: '@' + person.handle }),
            m ? h('div', { class: 'profile-extras' }, moodChip(m)) : null,
            h('p', { class: 'profile-bio', text: person.bio }),
            h('div', { class: 'profile-posts' }, h('h3', { text: 'Why you might click' }), h('ul', { class: 'reasons' }, reasonsFor(id).map((r) => h('li', { text: r })))),
            h('div', { class: 'profile-actions two' }, follow, h('button', { type: 'button', class: 'btn btn-outline', onclick: () => { api.close(); setTimeout(() => A.openProfile(id), 80); } }, 'View profile')),
            h('div', { class: 'profile-actions', style: 'margin-top:.6rem' }, h('button', { type: 'button', class: 'btn btn-outline', onclick: () => { api.close(); setTimeout(spin, 120); } }, '🎲 Spin again'))));
      }
    });
  }

  function spin() {
    const O = window.Offrolling;
    if (spinning || !O) { if (!O) toast('The rails are not ready yet'); return; }
    if (A.railMode !== 'people' && A.setRailMode) A.setRailMode('people');
    A.closeAllSheets();
    const ids = Object.keys(people).filter((id) => /^t\d+$/.test(id) && !A.isBlocked(id) && Number(id.slice(1)) < O.total);
    let pool = ids.filter((id) => !follows[id]); if (!pool.length) pool = ids; if (!pool.length) return;
    const mine = moodFor('me');
    const weighted = pool.flatMap((id) => (mine && moodFor(id) && moodFor(id).id === mine.id ? [id, id, id] : [id]));
    const target = Number(pick(weighted).slice(1));
    spinning = true; spinBtn.disabled = true;
    award(2, 'Spin', 'spins');
    const finish = () => {
      O.rollTo(target, true);
      spinning = false; spinBtn.disabled = false;
      const t = O.tile(target); const r = t.getBoundingClientRect();
      confetti(r.left + r.width / 2, r.top + r.height / 2, 60); buzz([20, 30, 20]);
      setTimeout(() => openDiscovery('t' + target), reduce ? 0 : 650);
    };
    if (reduce) { finish(); return; }
    const steps = ((target - O.start + O.total) % O.total) + O.total;
    let k = 0;
    (function next() {
      if (k >= steps) { finish(); return; }
      O.move(1); k++;
      setTimeout(next, 40 + 200 * Math.pow(k / steps, 3));
    })();
  }

  /* ================= Orbit ================= */
  let orbitApi = null;
  function openOrbit() {
    if (orbitApi) return;
    const opener = document.activeElement;
    let filter = 'all';
    award(1, 'Explored your orbit', 'orbits');
    const stage = h('div', { class: 'orbit-stage' });
    const legend = h('p', { class: 'orbit-legend' });
    const chips = h('div', { class: 'chips orbit-chips', role: 'tablist' });
    const back = h('button', { type: 'button', class: 'search-back', 'aria-label': 'Close orbit' }, '←');
    const screen = h('div', { class: 'orbit-screen', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Your orbit' },
      h('div', { class: 'search-bar' }, back, h('h2', { class: 'orbit-title', text: 'Your orbit' })), chips, stage, legend);
    screen.style.zIndex = '2500';
    document.body.append(screen);
    requestAnimationFrame(() => requestAnimationFrame(() => { screen.classList.add('open'); back.focus({ preventScroll: true }); }));
    const close = () => { screen.classList.remove('open'); setTimeout(() => screen.remove(), 250); orbitApi = null; window.removeEventListener('keydown', onKey); if (opener && opener.focus) try { opener.focus({ preventScroll: true }); } catch (_) { /* ignore */ } };
    const onKey = (e) => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('.sheet-backdrop')) { e.preventDefault(); close(); } };
    window.addEventListener('keydown', onKey);
    back.addEventListener('click', close);
    orbitApi = { close };

    const FILTERS = [['all', 'Everyone'], ['following', 'Following'], ['followers', 'Followers'], ['vibe', 'Same vibe']];
    function sets() {
      const all = Object.keys(people).filter((id) => id !== 'me' && !A.isBlocked(id));
      const inner = all.filter((id) => follows[id]);
      const middle = A.myFollowers.filter((id) => people[id] && !A.isBlocked(id) && !follows[id]);
      const rest = all.filter((id) => !inner.includes(id) && !middle.includes(id));
      const mine = moodFor('me');
      if (filter === 'following') return [inner.slice(0, 10), [], []];
      if (filter === 'followers') return [[], A.myFollowers.filter((id) => people[id] && !A.isBlocked(id)).slice(0, 12), []];
      if (filter === 'vibe') { const same = all.filter((id) => mine && moodFor(id) && moodFor(id).id === mine.id); return [same.slice(0, 6), same.slice(6, 14), same.slice(14, 22)]; }
      return [inner.slice(0, 8), middle.slice(0, 10), rest.slice(0, 14)];
    }
    function planet(id, ring, i, n) {
      const person = people[id]; const m = moodFor(id);
      const seen = A.statuses[id] && (A.statusSeen[id] || 0) < A.statuses[id].length;
      const angle = (360 / Math.max(n, 1)) * i + ring * 23;
      const size = ring === 0 ? 46 : ring === 1 ? 40 : 34;
      const inner = h('button', { type: 'button', class: 'planet' + (seen ? ' pulse' : ''), 'aria-label': person.name + (seen ? ', new status' : ''), title: person.name,
        style: 'width:' + size + 'px;height:' + size + 'px;margin:' + (-size / 2) + 'px;--a:' + (m ? m.colors[0] : '#9b1b3f') + ';--b:' + (m ? m.colors[1] : '#ff8a00') + ';animation-duration:var(--dur)',
        onclick: () => A.openProfile(id) }, h('img', { src: person.avatar, alt: '', draggable: 'false' }));
      return h('div', { class: 'planet-slot', style: 'transform: rotate(' + angle + 'deg) translateY(calc(var(--r) * -1)) rotate(' + (-angle) + 'deg)' }, inner);
    }
    function paint() {
      chips.replaceChildren(...FILTERS.map(([k, label]) => h('button', { type: 'button', class: 'chip' + (filter === k ? ' on' : ''), role: 'tab', 'aria-selected': String(filter === k), onclick: () => { filter = k; paint(); } }, label)));
      const [a, b, c] = sets();
      const rings = [[a, 0, 24, 40], [b, 1, 36, 62], [c, 2, 50, 86]];
      const me = people.me;
      stage.replaceChildren(
        ...rings.map(([list, ring, dur, size]) => h('div', { class: 'orbit-ring r' + ring, style: '--dur:' + dur + 's;--r:calc(var(--stage) * ' + (size / 200) + ')' },
          list.map((id, i) => planet(id, ring, i, list.length)))),
        h('div', { class: 'orbit-center' }, A.avatar(me, 'avatar-md'), h('span', { text: me.name })));
      const empty = !a.length && !b.length && !c.length;
      legend.textContent = empty
        ? (filter === 'following' ? 'Follow people to bring them into your inner orbit.' : filter === 'followers' ? 'No followers yet. Post something and they will come.' : 'No one matches this view yet.')
        : 'Inner: people you follow · Middle: your followers · Outer: the community. Pink pulse = unseen status. Tap anyone to open their profile.';
    }
    paint();
  }
  A.openOrbit = openOrbit;

  /* ================= Peek: press and hold a tile ================= */
  let peekTimer = 0; let peekEl = null; let startXY = null;
  function hidePeek() { clearTimeout(peekTimer); if (peekEl) { const el = peekEl; peekEl = null; el.classList.remove('open'); setTimeout(() => el.remove(), 150); } }
  function showPeek(tile) {
    const idx = Number(tile.dataset.id); const person = people['t' + idx];
    if (A.railMode !== 'people' && A.railTools && A.railTools[idx]) {
      const tl = A.railTools[idx]; const O2 = window.Offrolling; if (O2) O2.suppressClick(1500); buzz(12);
      peekEl = h('div', { class: 'peek', role: 'tooltip' }, h('div', { class: 'peek-top' }, h('img', { class: 'tool-peek-icon', src: tl.svg ? tl.svg() : '', alt: '' }), h('div', { class: 'peek-who' }, h('strong', { text: tl.label }), h('span', { text: tl.hint }))), h('p', { class: 'peek-hint', text: 'Tap to open \u00b7 release to close' }));
      peekEl.style.zIndex = '2400'; document.body.append(peekEl);
      const r0 = tile.getBoundingClientRect(); const w0 = peekEl.offsetWidth; const h0 = peekEl.offsetHeight; const top0 = !!tile.closest('.top');
      peekEl.style.left = Math.max(8, Math.min(innerWidth - w0 - 8, top0 ? r0.left + r0.width / 2 - w0 / 2 : r0.left - w0 - 10)) + 'px';
      peekEl.style.top = Math.max(8, Math.min(innerHeight - h0 - 8, top0 ? r0.bottom + 10 : r0.top + r0.height / 2 - h0 / 2)) + 'px';
      requestAnimationFrame(() => peekEl && peekEl.classList.add('open'));
      return;
    }
    if (!person) return;
    const O = window.Offrolling; if (O) O.suppressClick(1500);
    buzz(12);
    const m = moodFor(person.id); const sts = A.statuses[person.id] || [];
    const first = sts[sts.length - 1];
    const thumb = first ? (first.type === 'image' ? h('img', { class: 'peek-thumb', src: first.src, alt: '' }) : h('span', { class: 'peek-thumb peek-text', style: 'background:' + first.bg, text: first.text })) : null;
    peekEl = h('div', { class: 'peek', role: 'tooltip' },
      h('div', { class: 'peek-top' }, A.avatar(person, 'avatar-md'), h('div', { class: 'peek-who' }, h('strong', { text: person.name }), h('span', { text: '@' + person.handle }))),
      m ? moodChip(m) : null,
      h('p', { class: 'peek-bio', text: person.bio }),
      thumb ? h('div', { class: 'peek-status' }, thumb, h('span', { text: 'Latest status · ' + A.ago(new Date(first.date)) })) : null,
      h('p', { class: 'peek-hint', text: A.fmt(A.followerCount(person)) + ' followers · release to close' }));
    peekEl.style.zIndex = '2400';
    document.body.append(peekEl);
    const r = tile.getBoundingClientRect(); const w = peekEl.offsetWidth; const hgt = peekEl.offsetHeight;
    const inTop = !!tile.closest('.top');
    let left = inTop ? r.left + r.width / 2 - w / 2 : r.left - w - 10;
    let top = inTop ? r.bottom + 10 : r.top + r.height / 2 - hgt / 2;
    left = Math.max(8, Math.min(innerWidth - w - 8, left)); top = Math.max(8, Math.min(innerHeight - hgt - 8, top));
    peekEl.style.left = left + 'px'; peekEl.style.top = top + 'px';
    requestAnimationFrame(() => peekEl && peekEl.classList.add('open'));
  }
  document.addEventListener('pointerdown', (e) => {
    const tile = e.target.closest && e.target.closest('.top .img-container, .right .img-container');
    if (!tile) return;
    startXY = [e.clientX, e.clientY];
    clearTimeout(peekTimer);
    peekTimer = setTimeout(() => showPeek(tile), 450);
  }, true);
  document.addEventListener('pointermove', (e) => { if (startXY && Math.hypot(e.clientX - startXY[0], e.clientY - startXY[1]) > 10 && !peekEl) clearTimeout(peekTimer); }, true);
  const endPeek = () => { clearTimeout(peekTimer); if (peekEl) { const O = window.Offrolling; if (O) O.suppressClick(400); hidePeek(); } startXY = null; };
  document.addEventListener('pointerup', endPeek, true);
  document.addEventListener('pointercancel', endPeek, true);
  ['topRail', 'rightRail'].forEach((id) => { const r = document.getElementById(id); if (r) r.addEventListener('contextmenu', (e) => e.preventDefault()); });

  /* ================= Feed tools: Daily Roll strip and quick chips ================= */
  const PROMPTS = [
    'Show us your workspace', 'What is one thing you learned this week?', 'Share a photo of something green', 'What song is on repeat?', 'Describe your day in three words',
    'Best meal you ate recently?', 'A small win you are proud of', 'What would you tell your younger self?', 'Show your view right now', 'One goal for this month',
    'Who inspired you lately?', 'A tool you cannot live without', 'Your favourite place in your city', 'Something that made you laugh today', 'A skill you want to learn',
    'Your morning routine in one line', 'Best advice you ever got', 'What are you reading or watching?', 'Show something you made', 'Thank someone in the community'
  ];
  const tools = h('div', { class: 'feed-tools feed-anchor' });
  const dailyEl = h('div', { class: 'daily' });
  const spinBtn = h('button', { type: 'button', class: 'tool-chip', onclick: spin }, h('span', { 'aria-hidden': 'true', text: '🎲' }), ' Spin');
  const orbitBtn = h('button', { type: 'button', class: 'tool-chip', onclick: () => openOrbit() }, h('span', { 'aria-hidden': 'true', text: '🪐' }), ' Orbit');
  const moodBtn = h('button', { type: 'button', class: 'tool-chip', onclick: openMoodPicker }, h('span', { class: 'tool-mood', 'aria-hidden': 'true', text: '😄' }), ' Mood');
  const lvlBtn = h('button', { type: 'button', class: 'tool-chip', onclick: openAchievements });
  const chipRow = h('div', { class: 'tool-row' }, spinBtn, orbitBtn, moodBtn, lvlBtn);
  tools.append(dailyEl, chipRow);
  function renderDaily() {
    const today = dayKey(new Date());
    const dayNum = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
    const prompt = PROMPTS[dayNum % PROMPTS.length];
    const done = !!roll.daily[today];
    dailyEl.replaceChildren(
      h('span', { class: 'daily-streak', title: 'Daily streak' }, '🔥 ' + roll.streak),
      h('span', { class: 'daily-text' }, h('b', { text: 'Daily Roll: ' }), prompt),
      done ? h('span', { class: 'daily-done', text: '✓ Done' })
        : h('button', { type: 'button', class: 'btn btn-primary btn-small', onclick: () => { store.set('draft', prompt + ' #DailyRoll '); A.openPostComposer && A.openPostComposer(false); } }, 'Roll it'));
    const lv = levelOf(roll.xp);
    lvlBtn.replaceChildren(h('span', { 'aria-hidden': 'true', text: '⭐' }), ' Lv ' + lv.n);
    const mm = moodFor('me'); moodBtn.querySelector('.tool-mood').textContent = mm ? mm.emoji : '😄';
  }
  A.dailyPrompt = () => PROMPTS[Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000) % PROMPTS.length];
  renderDaily();
  document.addEventListener('roll:changed', renderDaily);
  document.addEventListener('mood:changed', renderDaily);
  const top = feed && feed.querySelector('.feed-top');
  if (top) top.after(tools);
})();
