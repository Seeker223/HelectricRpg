/*
 * Need AI: the app's own assistant (flagship).
 * Runs on this device with a built-in engine: app help, post drafting, rewriting, hashtags,
 * feed summaries, people finder, icebreakers, stats. Optionally connect your own model endpoint
 * in the AI settings and open-ended questions go there first (see README, "Connecting a model").
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A) return;
  const { h, store, toast, people, posts } = A;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const cfg = Object.assign({ endpoint: '' }, store.get('aiSettings', {}));
  const history = store.get('aiChat', []);
  const saveHist = () => { history.splice(0, Math.max(0, history.length - 30)); store.set('aiChat', history); };
  const STOP = new Set('a an the and or of to for in on with about me my i is are was be it this that please can you could would some any who what which find suggest recommend people person someone friends follow like likes love into interested interest passionate enjoy enjoys about who\'s that\'s'.split(' '));
  const words = (t) => (t.toLowerCase().match(/[a-z0-9']{3,}/g) || []).filter((w) => !STOP.has(w));
  const clean = (t) => t.replace(/\s+/g, ' ').trim();

  /* ---------- actions (persistable as data) ---------- */
  const OPS = {
    composer: (arg) => { store.set('draft', arg); A.closeAllSheets(); closeScreen(); setTimeout(() => A.openPostComposer && A.openPostComposer(false), 120); },
    profile: (arg) => { closeScreen(); setTimeout(() => A.openProfile(arg), 120); },
    search: (arg) => { closeScreen(); setTimeout(() => A.openSearch(arg), 120); },
    copy: (arg) => { try { navigator.clipboard.writeText(arg).then(() => toast('Copied')); } catch (_) { toast('Could not copy'); } },
    call: (arg) => { closeScreen(); setTimeout(() => A[arg] && A[arg](), 120); },
    ask: (arg) => ask(arg)
  };

  /* ---------- knowledge base ---------- */
  const KB = [
    { k: /search|find (a )?(post|person)/, a: 'Tap the magnifier at the bottom. You can search people, posts and comments, and small typos are forgiven. Trending topics show up before you type.', act: [['Open search', 'search', '']] },
    { k: /status|story|stories|ring/, a: 'Tap the pink ring around any profile photo to watch their status. To post your own, open your profile and tap **Add status**. Statuses last 24 hours.', act: [['Add a status', 'call', 'openStatusComposer']] },
    { k: /dark|light|theme|night mode/, a: 'Open your profile, then **Settings**, and flip the **Dark mode** switch. Your choice is remembered.', act: [['Open settings', 'call', 'openSettings']] },
    { k: /collection|bundle|playlist/, a: 'Collections group posts and people you love. Use **Add to collection** in a post menu or on a profile, then **Roll through** them like a deck.', act: [['Open collections', 'call', 'openCollections']] },
    { k: /orbit/, a: 'Orbit draws your network as circles around you: people you follow inside, your followers in the middle, the community outside.', act: [['Open Orbit', 'call', 'openOrbit']] },
    { k: /spin|discover|meet someone/, a: 'Tap **Spin** above the feed. The rails roll and land on someone new, with a reason why you might click.' },
    { k: /peek|long press|press and hold/, a: 'Press and hold any circle in the rails to peek at a person without opening the profile.' },
    { k: /mood|vibe/, a: 'Set a mood for 12 hours from the **Mood** chip. It colours your ring and shows next to your posts.' },
    { k: /capsule|schedule|later/, a: 'In the post composer, tap **Time capsule** to keep a post sealed until a time you choose. Try "In 1 minute" to see it open.' },
    { k: /poll|vote/, a: 'In the post composer, tap **Poll**. Your text is the question. Add 2 to 4 options and choose how long it runs.' },
    { k: /room|group chat|live chat/, a: 'Rolling rooms are live rooms where members sit in a ring that rolls to whoever speaks. Open **Rooms** above the feed.', act: [['Open rooms', 'call', 'openRooms']] },
    { k: /call|video call|voice call|ring/, a: 'Open a chat or a profile and tap 📞 or 🎥. Calls are a front-end demo: your mic and camera are real, the other person is simulated.', act: [['Call history', 'call', 'openCallHistory']] },
    { k: /voice (note|message|post)|record/, a: 'In a chat tap 🎙️ to send a voice message. In the post composer tap **Voice** to attach a recording to a post.' },
    { k: /video/, a: 'In the post composer tap **Video** to attach a clip (up to 3 minutes). It plays right in the feed.' },
    { k: /photo|picture|image/, a: 'In the post composer tap **Add photos** and select up to 6 at once. They show as a swipeable gallery.' },
    { k: /block|report|harass|abuse/, a: 'Open someone\'s profile (or a post menu) and use the ⋯ options to **Block** or **Report**. Blocked people disappear from your feed, search and chats.' },
    { k: /save|bookmark/, a: 'Tap the bookmark on a post to save it. Find saved posts in your profile menu.', act: [['Saved posts', 'call', 'openSaved']] },
    { k: /notif/, a: 'The bell at the bottom shows what is new: likes, comments, followers and messages.', act: [['Open notifications', 'call', 'openNotifications']] },
    { k: /edit (my )?profile|change (my )?(name|photo|bio|avatar)/, a: 'Open your profile and tap **Edit profile** to change your name, bio, location and photo.', act: [['Edit profile', 'call', 'openEditProfile']] },
    { k: /delete (a |my )?post|remove (a |my )?post/, a: 'Open the ⋯ menu on your own post and choose **Delete post**.' },
    { k: /log ?out|sign out|account|password/, a: 'Open your profile, then **Settings** to log out or manage your account. Accounts here are stored on this device only.' },
    { k: /today|dashboard|home screen/, a: '**Today** gives you your streak, Daily Roll, unseen statuses and shortcuts in one place.', act: [['Open Today', 'call', 'openToday']] },
    { k: /xp|level|badge|streak|achievement|score/, a: null, stats: true },
    { k: /need ai|who are you|what are you|your name/, a: 'I am **Need AI**, the assistant built into NEED. I can help you write posts, polish text, find people, catch up on your feed and learn the app.' }
  ];

  /* ---------- text tools ---------- */
  function topicFrom(q) {
    const m = /(?:about|on|for|regarding)\s+(.+?)[.?!]*$/i.exec(q) || /(?:post|caption|status)\s*[:\-]\s*(.+)$/i.exec(q);
    return m ? clean(m[1]).replace(/^(a|an|the|my)\s+/i, '') : '';
  }
  const tag = (t) => '#' + t.replace(/[^a-z0-9]/gi, '');
  function hashtags(text) {
    const ws = [...new Set(words(text))].filter((w) => w.length > 3).slice(0, 4);
    const out = ws.map((w) => tag(w.charAt(0).toUpperCase() + w.slice(1)));
    out.push('#NeedAI'); return out.slice(0, 5);
  }
  const TONES = {
    friendly: (t) => 'Hey everyone! Today I have been thinking about ' + t + '. What is your take? Tell me below 👇',
    professional: (t) => 'A short reflection on ' + t + ': what I have learned so far and what I am still figuring out. I would value your perspective.',
    hype: (t) => t.toUpperCase() + ' is the vibe right now 🔥 Who is with me?!',
    funny: (t) => 'Me trying to explain ' + t + ' to my friends: "it is complicated" 😂 Anyone else?',
    question: (t) => 'Quick question for the community: what is your best tip on ' + t + '?',
    story: (t) => 'Small story time. Something about ' + t + ' surprised me this week, and it made me rethink a few things. Want the full story?'
  };
  function drafts(topic, tone) {
    const order = Object.keys(TONES).sort(() => Math.random() - 0.5);
    if (tone && TONES[tone]) { order.splice(order.indexOf(tone), 1); order.unshift(tone); }
    return order.slice(0, 3).map((k) => ({ tone: k, text: TONES[k](topic) + ' ' + hashtags(topic).slice(0, 3).join(' ') }));
  }
  function rewrite(text, tone) {
    let t = clean(text);
    const sentences = (x) => x.split(/(?<=[.!?])\s+/);
    if (tone === 'short') { const s = sentences(t)[0]; return s.length > 140 ? s.slice(0, 137).trim() + '…' : s; }
    if (tone === 'professional') {
      const map = { gonna: 'going to', wanna: 'want to', gotta: 'have to', u: 'you', ur: 'your', pls: 'please', thx: 'thank you', cant: 'cannot', dont: 'do not', wont: 'will not', im: 'I am', ive: 'I have', lol: '', omg: '' };
      t = t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '').replace(/!{2,}/g, '!').replace(/\b[a-z']+\b/gi, (w) => (map[w.toLowerCase()] !== undefined ? map[w.toLowerCase()] : w));
      t = sentences(clean(t)).map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(' ');
      return /[.!?]$/.test(t) ? t : t + '.';
    }
    if (tone === 'hype') { const ss = sentences(t); ss[0] = ss[0].toUpperCase().replace(/[.]$/, '!'); return ss.join(' ') + ' 🔥🔥'; }
    if (tone === 'funny') return t.replace(/[.!?]*$/, '') + '… and that is my villain origin story 😂';
    return (/^(hey|hi|hello)/i.test(t) ? '' : 'Hey! ') + t.replace(/\.$/, '!') + ' 😊';
  }
  const toneOf = (q) => /professional|formal|polish|business/.test(q) ? 'professional' : /short|concise|trim|tighten/.test(q) ? 'short' : /hype|excit|energ/.test(q) ? 'hype' : /funny|humou?r|joke/.test(q) ? 'funny' : /friendly|casual|warm/.test(q) ? 'friendly' : null;

  /* ---------- context helpers ---------- */
  const bellCount = () => { const el = document.querySelector('[data-nav="notifications"]'); const m = el && /(\d+) unread/.exec(el.getAttribute('alt') || ''); return m ? Number(m[1]) : 0; };
  function feedSummary() {
    const vis = Object.values(posts).filter((p) => !p.el.hidden && !(p.unlockAt && p.unlockAt > Date.now()));
    const top = vis.slice().sort((a, b) => A.likeCount(b) - A.likeCount(a)).slice(0, 3);
    const unseen = Object.keys(A.statuses).filter((id) => id !== 'me' && people[id] && !A.isBlocked(id) && (A.statusSeen[id] || 0) < A.statuses[id].length).length;
    const lines = ['**Here is your catch-up:**', '- ' + vis.length + ' posts in your feed', '- ' + unseen + ' unseen status' + (unseen === 1 ? '' : 'es'), '- ' + bellCount() + ' unread notifications and ' + (A.unreadChats ? A.unreadChats() : 0) + ' unread messages'];
    if (top.length) { lines.push('**Most liked right now:**'); top.forEach((p) => lines.push('- ' + people[p.author].name + ': ' + A.postLabel(p).slice(0, 70) + ' (' + A.fmt(A.likeCount(p)) + ' likes)')); }
    return lines.join('\n');
  }
  function findPeople(q) {
    const ws = words(q.replace(/people|person|someone|friends/g, ''));
    const all = Object.values(people).filter((p) => p.id !== 'me' && p.id !== 'a-ai' && !A.isBlocked(p.id));
    const scored = all.map((p) => { const hay = (p.name + ' ' + p.bio + ' ' + (p.location || '')).toLowerCase(); return [p, ws.reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0)]; }).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
    return { matched: scored.length > 0, list: (scored.length ? scored.map((x) => x[0]) : all.sort(() => Math.random() - 0.5)).slice(0, 3) };
  }
  const iceFor = (p) => {
    const first = p.name.split(' ')[0]; const b = (p.bio || '').replace(/\.$/, '').toLowerCase();
    return ['Hi ' + first + '! I saw you ' + (b ? 'are into: ' + b.slice(0, 60) : 'on Need AI') + '. How did you get started?', 'Hey ' + first + ', loved your recent post. What are you working on next?', 'Hello ' + first + '! Any tip for someone new to the community?'];
  };

  /* ---------- the engine (local) ---------- */
  function respond(q, ctx) {
    const t = q.toLowerCase().trim();
    if (ctx && ctx.post) {
      const p = ctx.post; const who = people[p.author].name.split(' ')[0]; const body = clean((p.text || p.title || '')).slice(0, 400);
      const first = body.split(/(?<=[.!?])\s+/)[0] || 'a post with media';
      return { text: '**Quick take on ' + who + '\'s post:**\n' + first + (body.length > first.length ? ' …' : '') + '\n\n**Reply ideas:**', actions: ['Great point, ' + who + '! Thanks for sharing this.', 'I had a similar experience. Can you tell us more?', 'This made my day 🔥'].map((s) => ({ label: s, op: 'copy', arg: s, chip: true })) };
    }
    if (/^(hi|hello|hey|yo|good (morning|afternoon|evening))\b/.test(t)) return { text: pick(['Hey ' + people.me.name.split(' ')[0] + '! What can I do for you today?', 'Hello! Ready when you are. Want to draft a post, catch up on your feed, or find someone to follow?']) };
    if (/thank/.test(t)) return { text: pick(['Anytime! 😊', 'Happy to help.', 'You got it.']) };
    if (/(write|draft|create|compose|generate|make).*(post|caption|status)|post idea|what should i post/.test(t)) {
      const topic = topicFrom(q);
      if (!topic) return { text: 'Happy to help. What should the post be about? For example: "write a funny post about Monday mornings".', chips: ['Write a post about my weekend', 'Write a hype post about shipping my project', 'Write a professional post about learning'] };
      const ds = drafts(topic, toneOf(t));
      return { text: 'Here are three drafts about **' + topic + '**. Tap one to open it in the composer:', drafts: ds };
    }
    if (/hashtag/.test(t)) {
      const m = /[:"“](.+)["”]?$/.exec(q); const src = m ? m[1] : topicFrom(q) || q.replace(/.*hashtags?/i, '');
      if (words(src).length < 1) return { text: 'Give me some text or a topic and I will suggest hashtags. Example: hashtags for "launching my new app".' };
      const hs = hashtags(src).join(' '); return { text: 'Try these:\n' + hs, actions: [{ label: 'Copy hashtags', op: 'copy', arg: hs }] };
    }
    if (/(rewrite|rephrase|polish|improve|shorten|tighten|make (it|this)|fix (my|this))/.test(t)) {
      const m = /:\s*(.+)$/s.exec(q); const src = m ? m[1].replace(/^["“'\s]+|["”'\s]+$/g, '') : '';
      if (!src.trim()) return { text: 'Send me the text after a colon and tell me the tone. Example: make it professional: "hey guys im gonna launch my app soon".' };
      const tone = toneOf(t) || 'friendly'; const out = rewrite(src, tone);
      return { text: '**' + tone[0].toUpperCase() + tone.slice(1) + ' version:**\n' + out, actions: [{ label: 'Use in a post', op: 'composer', arg: out }, { label: 'Copy', op: 'copy', arg: out }] };
    }
    if (/summar|catch me up|what.?s new|what did i miss|my feed/.test(t)) return { text: feedSummary(), actions: [{ label: 'Open Today', op: 'call', arg: 'openToday' }] };
    if (/(icebreaker|what (do|should) i (say|message|text)|start a conversation|first message)/.test(t)) {
      const named = Object.values(people).find((p) => p.id !== 'me' && t.includes(p.name.split(' ')[0].toLowerCase())) || pick(Object.values(people).filter((p) => /^t\d+$/.test(p.id)));
      return { text: 'Message ideas for **' + named.name + '**:', actions: iceFor(named).map((s) => ({ label: s, op: 'copy', arg: s, chip: true })).concat([{ label: 'Open ' + named.name.split(' ')[0] + '\'s profile', op: 'profile', arg: named.id }]) };
    }
    if (/(find|suggest|recommend|who (should|can|do)|any(one| one)|introduce).*(people|person|follow|friends?|someone|connect|into|like|who)|people (who|like|into)/.test(t)) {
      const r = findPeople(q);
      return { text: r.matched ? 'These people match what you described:' : 'I could not match that exactly, so here are three people worth meeting:', actions: r.list.map((p) => ({ label: p.name + ' · ' + (p.bio || '').slice(0, 40), op: 'profile', arg: p.id })), chips: ['Spin the rails'] };
    }
    if (/poll/.test(t) && /(idea|suggest|what|give|example)/.test(t)) return { text: '**Poll ideas:**\n- Coffee or tea to start your day?\n- Which feature should we build next?\n- Morning workout or evening workout?\n- Dark mode or light mode?', actions: [{ label: 'Create a poll', op: 'call', arg: 'openPostComposer' }] };
    if (/spin the rails|spin/.test(t) && !/how/.test(t)) return { text: 'Close this screen and tap **Spin** above the feed. I will be here when you get back!' };
    if (/joke|funny/.test(t) && !/post|write/.test(t)) return { text: pick(['Why did the developer go broke? Because he used up all his cache. 😄', 'I would tell you a UDP joke, but you might not get it.', 'There are 10 kinds of people: those who understand binary and those who do not.']) };
    if (/motivat|inspire|encourage/.test(t)) return { text: pick(['Small steps still move you forward. Post one thing today. 🌱', 'Progress beats perfect. Ship it, then polish it.', 'You are building something people will want. Keep rolling. 🔥']) };
    if (/what (time|day|date)/.test(t)) return { text: 'It is ' + new Date().toLocaleString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit', month: 'long', day: 'numeric' }) + '.' };
    if (/daily roll|prompt|idea/.test(t)) { const p = A.dailyPrompt ? A.dailyPrompt() : 'Share something you made'; return { text: 'Today\'s Daily Roll: **' + p + '**', actions: [{ label: 'Roll it', op: 'composer', arg: p + ' #DailyRoll ' }] }; }
    for (const e of KB) if (e.k.test(t)) {
      if (e.stats) { const r = A.rollInfo && A.rollInfo(); return { text: r ? 'You are **Level ' + r.level.n + ' · ' + r.level.name + '** with ' + r.xp + ' XP, a ' + r.streak + '-day streak, and ' + r.badges + '/' + r.badgeTotal + ' badges.' : 'Your Roll Score lives in Achievements.', actions: [{ label: 'Achievements', op: 'call', arg: 'openAchievementsLater' }] }; }
      return { text: e.a, actions: (e.act || []).map(([label, op, arg]) => ({ label, op, arg })) };
    }
    return null;
  }
  const FALLBACK = { text: 'I am not sure I got that. Here is what I am good at:\n- Writing post drafts and captions\n- Rewriting text in a tone you choose\n- Hashtags and poll ideas\n- Catching you up on your feed\n- Finding people and icebreakers\n- Explaining how anything in Need AI works', chips: ['Write a post about my day', 'Catch me up', 'Find people into music', 'How do collections work?'] };
  A.aiAnswerText = (q) => { const r = respond(q) || FALLBACK; return clean((r.text || '').replace(/\*\*/g, '').replace(/\n- /g, ' ')) .slice(0, 400); };

  /* ---------- optional remote model ---------- */
  const SYSTEM = 'You are Need AI, the friendly assistant inside the NEED social app. Be concise and practical. Help with writing posts, rewriting text, finding people, and explaining app features.';
  async function remote(q) {
    if (!cfg.endpoint) return null;
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 20000);
    try {
      const msgs = history.filter((m) => m.text).slice(-10).map((m) => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.text }));
      const res = await fetch(cfg.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ system: SYSTEM, messages: msgs.concat([{ role: 'user', content: q }]) }), signal: ctl.signal });
      if (!res.ok) throw new Error('bad status');
      const j = await res.json();
      return (j.reply || j.text || (j.choices && j.choices[0] && (j.choices[0].message ? j.choices[0].message.content : j.choices[0].text)) || (j.content && j.content[0] && j.content[0].text) || '').toString().trim() || null;
    } catch (_) { return null; } finally { clearTimeout(to); }
  }

  /* ---------- screen ---------- */
  let screen = null; let thread = null; let busy = false; let streamTimer = 0;
  const closeScreen = () => { if (screen) screen._close(); };
  function md(text) {
    const box = h('div', { class: 'ai-md' }); let ul = null;
    String(text || '').split('\n').forEach((line) => {
      const li = /^- (.*)$/.exec(line);
      const inline = (s) => { const f = document.createDocumentFragment(); s.split(/(\*\*[^*]+\*\*)/).forEach((p) => f.append(/^\*\*.*\*\*$/.test(p) ? h('strong', { text: p.slice(2, -2) }) : document.createTextNode(p))); return f; };
      if (li) { if (!ul) { ul = h('ul'); box.append(ul); } ul.append(h('li', null, inline(li[1]))); }
      else { ul = null; if (line.trim()) box.append(h('p', null, inline(line))); }
    });
    return box;
  }
  function renderMsg(m, animate) {
    const row = h('div', { class: 'ai-row ' + m.role });
    if (m.role === 'ai') row.append(h('span', { class: 'ai-orb small', 'aria-hidden': 'true' }));
    const bubble = h('div', { class: 'ai-bubble' });
    row.append(bubble); thread.append(row);
    const extras = () => {
      if (m.drafts) bubble.append(h('div', { class: 'ai-drafts' }, m.drafts.map((d) => h('button', { type: 'button', class: 'ai-draft', onclick: () => OPS.composer(d.text) }, h('b', { text: d.tone }), h('span', { text: d.text })))));
      if (m.actions && m.actions.length) bubble.append(h('div', { class: 'ai-actions' }, m.actions.map((a) => h('button', { type: 'button', class: 'ai-act' + (a.chip ? ' chip-like' : ''), onclick: () => OPS[a.op] && OPS[a.op](a.arg) }, a.label))));
      if (m.chips && m.chips.length) bubble.append(h('div', { class: 'ai-actions' }, m.chips.map((c) => h('button', { type: 'button', class: 'ai-act', onclick: () => ask(c) }, c))));
      thread.scrollTop = thread.scrollHeight;
    };
    if (m.role === 'user') { bubble.textContent = m.text; thread.scrollTop = thread.scrollHeight; return; }
    if (!animate) { bubble.append(md(m.text)); extras(); return; }
    // stream the words in
    const ws = (m.text || '').split(/(\s+)/); let i = 0; let shown = '';
    clearInterval(streamTimer);
    streamTimer = setInterval(() => {
      shown += ws.slice(i, i + 3).join(''); i += 3; bubble.replaceChildren(md(shown)); thread.scrollTop = thread.scrollHeight;
      if (i >= ws.length) { clearInterval(streamTimer); busy = false; sendBtn && (sendBtn.disabled = !input.value.trim()); extras(); }
    }, 35);
  }
  let input = null; let sendBtn = null;
  async function ask(q, ctx) {
    q = clean(q); if (!q || busy) return;
    if (!screen) { open(); setTimeout(() => ask(q, ctx), 350); return; }
    busy = true; if (sendBtn) sendBtn.disabled = true;
    hero && (hero.hidden = true);
    const um = { role: 'user', text: q }; history.push(um); saveHist(); renderMsg(um);
    if (A.award) A.award(1, 'Asked Need AI', 'ai');
    const typing = h('div', { class: 'ai-row ai' }, h('span', { class: 'ai-orb small' }), h('div', { class: 'ai-bubble' }, h('div', { class: 'chat-typing', style: 'display:flex' }, h('span'), h('span'), h('span'))));
    thread.append(typing); thread.scrollTop = thread.scrollHeight;
    let res = respond(q, ctx); let viaRemote = false;
    if (!res && cfg.endpoint) { const r = await remote(q); if (r) { res = { text: r }; viaRemote = true; } }
    if (!res) res = FALLBACK;
    await new Promise((r) => setTimeout(r, viaRemote ? 0 : 450 + Math.random() * 500));
    typing.remove();
    const am = { role: 'ai', text: res.text, actions: res.actions, drafts: res.drafts, chips: res.chips };
    history.push(am); saveHist();
    if (!document.contains(thread)) { busy = false; return; }
    renderMsg(am, true);
  }
  A.askNeedAI = (q, ctx) => ask(q, ctx);
  let hero = null;

  function open(initial) {
    if (screen) { if (initial) ask(initial); return; }
    const opener = document.activeElement;
    A.closeAllSheets();
    const back = h('button', { type: 'button', class: 'search-back', 'aria-label': 'Close Need AI' }, '←');
    const fresh = h('button', { type: 'button', class: 'ai-icon-btn', 'aria-label': 'New chat', title: 'New chat' }, '➕');
    const gear = h('button', { type: 'button', class: 'ai-icon-btn', 'aria-label': 'AI settings', title: 'AI settings' }, '⚙️');
    thread = h('div', { class: 'ai-thread', 'aria-live': 'polite' });
    const sugg = ['Write a post about my weekend', 'Catch me up on my feed', 'Find people into music', 'Make it professional: "hey guys im gonna launch my app soon"', 'Give me a poll idea', 'How do collections work?', 'Hashtags for "launching my new app"', 'What should I message Rita?'];
    hero = h('div', { class: 'ai-hero' }, h('div', { class: 'ai-orb big', 'aria-hidden': 'true' }), h('h2', { text: 'Hi ' + people.me.name.split(' ')[0] + ', I am Need AI' }), h('p', { text: 'Your assistant for writing, discovering and getting around NEED.' }),
      h('div', { class: 'ai-suggest' }, sugg.map((s) => h('button', { type: 'button', class: 'ai-act', onclick: () => ask(s) }, s))));
    input = h('input', { type: 'text', class: 'comment-input', placeholder: 'Ask Need AI anything…', maxlength: '600', 'aria-label': 'Message Need AI', enterkeyhint: 'send' });
    sendBtn = h('button', { type: 'submit', class: 'btn btn-primary btn-send', disabled: true }, 'Send');
    input.addEventListener('input', () => { sendBtn.disabled = busy || !input.value.trim(); });
    const form = h('form', { class: 'comment-form ai-form', autocomplete: 'off' }, input, sendBtn);
    const note = h('p', { class: 'ai-note', text: cfg.endpoint ? 'Connected to your model for open-ended questions.' : 'Runs on your device. Connect a model in ⚙️ for open-ended answers.' });
    screen = h('div', { class: 'ai-screen', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Need AI' },
      h('div', { class: 'search-bar ai-bar' }, back, h('span', { class: 'ai-orb small' }), h('div', { class: 'ai-title' }, h('strong', { text: 'Need AI' }), h('span', { class: 'ai-flag', text: 'Flagship assistant' })), fresh, gear),
      h('div', { class: 'ai-body' }, hero, thread), form, note);
    screen.style.zIndex = '2700'; document.body.append(screen);
    requestAnimationFrame(() => requestAnimationFrame(() => { screen.classList.add('open'); input.focus({ preventScroll: true }); }));
    const onKey = (e) => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('.sheet-backdrop')) { e.preventDefault(); screen._close(); } };
    window.addEventListener('keydown', onKey);
    screen._close = () => { clearInterval(streamTimer); busy = false; window.removeEventListener('keydown', onKey); const s = screen; screen = null; thread = null; s.classList.remove('open'); setTimeout(() => s.remove(), 250); if (opener && opener.focus) try { opener.focus({ preventScroll: true }); } catch (_) { /* ignore */ } };
    back.addEventListener('click', () => screen._close());
    fresh.addEventListener('click', () => { history.length = 0; saveHist(); thread.replaceChildren(); hero.hidden = false; busy = false; clearInterval(streamTimer); });
    gear.addEventListener('click', openSettings);
    form.addEventListener('submit', (e) => { e.preventDefault(); const q = input.value; input.value = ''; sendBtn.disabled = true; ask(q); });
    if (history.length) { hero.hidden = true; history.forEach((m) => renderMsg(m, false)); }
    if (initial) setTimeout(() => ask(initial), 300);
  }

  function openSettings() {
    A.openSheet({
      label: 'AI settings',
      className: 'action-sheet',
      build(panel, api) {
        const ep = h('input', { type: 'url', class: 'text-input', placeholder: 'https://your-server.example/ai', 'aria-label': 'Model endpoint URL', value: cfg.endpoint });
        const status = h('p', { class: 'field-hint', text: cfg.endpoint ? 'Open-ended questions go to this endpoint first.' : 'No model connected. Need AI uses its built-in engine.' });
        const save = h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { cfg.endpoint = ep.value.trim(); store.set('aiSettings', cfg); toast(cfg.endpoint ? 'Model endpoint saved' : 'Using the built-in engine'); api.close(); } }, 'Save');
        const test = h('button', { type: 'button', class: 'btn btn-outline', onclick: async () => { const old = cfg.endpoint; cfg.endpoint = ep.value.trim(); status.textContent = 'Testing…'; const r = await remote('Say hello in five words.'); cfg.endpoint = old; status.textContent = r ? 'Works! It replied: ' + r.slice(0, 80) : 'Could not reach it. Check the URL and that it allows requests from this page (CORS).'; } }, 'Test');
        const clear = h('button', { type: 'button', class: 'btn btn-outline', onclick: () => { history.length = 0; saveHist(); toast('Conversation cleared'); api.close(); if (screen) { thread.replaceChildren(); hero.hidden = false; } } }, 'Clear conversation');
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'AI settings' })),
          h('div', { class: 'sheet-body' }, h('p', { class: 'field-hint', text: 'Optional. Point Need AI at your own model server. It receives {system, messages} as JSON and should return {reply}. Do not put secret keys in the browser.' }), ep, status, h('div', { class: 'col-actions' }, test, save), clear));
      }
    });
  }
  A.openAI = open; A.openAISettings = openSettings;
  A.menuExtras.unshift({ label: '✨ Need AI', fn: () => open() });
  const row = document.querySelector('.tool-row');
  if (row) row.insertBefore(h('button', { type: 'button', class: 'tool-chip ai-chip', onclick: () => open() }, h('span', { 'aria-hidden': 'true', text: '✨' }), ' Need AI'), row.firstChild);

  /* post menu: ask Need AI about a post */
  const prevPM = A.postMenuExtras;
  A.postMenuExtras = (p) => (prevPM ? prevPM(p) : []).concat([{ label: '✨ Ask Need AI about this post', fn: () => { open(); setTimeout(() => ask('What do you think about this post?', { post: p }), 350); } }]);

  /* composer helper chip */
  const prevCE = A.composerExtras;
  A.composerExtras = (ctx) => {
    const base = prevCE ? prevCE(ctx) : null;
    const out = h('div', { class: 'ai-compose-out' });
    const btn = (label, fn) => h('button', { type: 'button', class: 'chip', onclick: fn }, label);
    const need = () => { const t = ctx.getText().trim(); if (!t) { out.replaceChildren(h('p', { class: 'field-hint', text: 'Write something first, then I can polish it.' })); return null; } return t; };
    const show = (label, text) => out.replaceChildren(h('p', { class: 'field-hint', text: label }), h('p', { class: 'ai-suggestion', text }), h('div', { class: 'col-actions' }, h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: () => out.replaceChildren() }, 'Dismiss'), h('button', { type: 'button', class: 'btn btn-primary btn-small', onclick: () => { ctx.setText && ctx.setText(text); out.replaceChildren(); } }, 'Use this')));
    const tools = h('div', { class: 'chips ai-chips' }, h('span', { class: 'ai-spark', 'aria-hidden': 'true', text: '✨' }),
      btn('Polish', () => { const t = need(); if (t) show('Professional', rewrite(t, 'professional')); }),
      btn('Friendlier', () => { const t = need(); if (t) show('Friendly', rewrite(t, 'friendly')); }),
      btn('Shorter', () => { const t = need(); if (t) show('Shorter', rewrite(t, 'short')); }),
      btn('Hashtags', () => { const t = need(); if (t) show('Add hashtags', t + ' ' + hashtags(t).join(' ')); }),
      btn('Ideas', () => { const d = drafts(pick(['my day', 'something I learned', 'a small win', 'what I am building']), null); show('Idea from Need AI', d[0].text); }));
    if (A.award) { /* XP handled on ask */ }
    return Object.assign({}, base || { valid: () => true, data: () => ({}) }, { node: h('div', null, h('div', { class: 'ext' }, tools, out), base ? base.node : null) });
  };

  /* initial welcome in history */
})();
