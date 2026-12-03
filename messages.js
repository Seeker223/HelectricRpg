/*
 * Direct messages: inbox, chat, unread counts and friendly simulated replies.
 * Conversations are saved on this device ("need.chats").
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A) return;
  const { h, store, toast, people } = A;

  const chats = store.get('chats', null) || (() => {
    const seed = {
      t2: { messages: [{ id: 'm1', from: 't2', text: 'Hey! Welcome to the community. Let me know if you need help finding your way around.', date: A.mins(12) }], unread: 1 },
      'a-ai': { messages: [{ id: 'm2', from: 'a-ai', text: 'Hi, I am Need AI. Ask me anything about the app, like how search or statuses work.', date: A.mins(95) }], unread: 1 },
      t5: { messages: [{ id: 'm3', from: 't5', text: 'Great to see you here!', date: A.mins(60 * 30) }, { id: 'm4', from: 'me', text: 'Thanks, glad to be here.', date: A.mins(60 * 29) }], unread: 0 }
    };
    store.set('chats', seed);
    return seed;
  })();
  const save = () => store.set('chats', chats);
  const last = (c) => c.messages[c.messages.length - 1];
  const unreadChats = () => Object.values(chats).reduce((n, c) => n + (c.unread || 0), 0);
  A.unreadChats = unreadChats;
  A.markChatRead = (id) => { if (chats[id] && chats[id].unread) { chats[id].unread = 0; save(); changed(); } };
  A.chatMessages = (id) => (chats[id] ? chats[id].messages : []);
  const changed = () => document.dispatchEvent(new CustomEvent('chats:changed'));

  let openChatId = null; // which conversation is on screen right now

  function addMessage(personId, from, text, extra) {
    const c = chats[personId] || (chats[personId] = { messages: [], unread: 0 });
    const m = Object.assign({ id: 'm' + Date.now() + Math.random().toString(36).slice(2, 5), from, text, date: new Date().toISOString() }, extra || {});
    c.messages.push(m);
    if (from !== 'me' && openChatId !== personId) c.unread = (c.unread || 0) + 1;
    save(); changed();
    document.dispatchEvent(new CustomEvent('chat:message', { detail: { personId, message: m } }));
    return m;
  }

  // used by the activity engine too
  A.addChatMessage = addMessage;
  A.receiveMessage = (personId, text) => {
    if (A.isBlocked(personId)) return;
    addMessage(personId, personId, text);
    if (openChatId !== personId) A.pushNotification({ type: 'message', who: personId, text: 'sent you a message: “' + (text.length > 60 ? text.slice(0, 57) + '…' : text) + '”', target: ['chat', personId] });
  };

  /* ---------- simulated replies ---------- */
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const generic = ['Haha, nice one!', 'Interesting, tell me more.', 'I was just thinking the same thing.', 'Sounds good to me.', 'Let me get back to you on that.', 'That is great to hear!', 'Totally agree.', 'Ha, I like that.'];
  A.replyText = (id, t) => replyFor(id, t);
  function replyFor(personId, text) {
    const t = text.toLowerCase();
    if (personId === 'a-ai') {
      if (/search/.test(t)) return 'Tap the magnifier at the bottom. You can search people, posts and comments, and small typos are forgiven.';
      if (/status/.test(t)) return 'Tap the pink ring around any profile photo to watch their status. Add your own from your profile.';
      if (/dark|theme|light/.test(t)) return 'Open your profile, then Settings, and flip the Dark mode switch.';
      if (/hello|hi\b|hey/.test(t)) return 'Hello! How can I help you today?';
      return 'I can help with search, statuses, posts, saved items and settings. What would you like to know?';
    }
    if (/\b(hi|hello|hey|good (morning|afternoon|evening))\b/.test(t)) return 'Hey! How are you doing?';
    if (/thank/.test(t)) return 'You are welcome!';
    if (/\?\s*$/.test(t)) return 'Good question. Let me think about it and get back to you.';
    if (/\b(bye|later|goodnight)\b/.test(t)) return 'Talk soon!';
    return generic[Math.floor(Math.random() * generic.length)];
  }

  /* ---------- chat sheet ---------- */
  function openChat(personId) {
    const person = people[personId];
    if (!person || personId === 'me') return;
    if (A.isBlocked(personId)) { toast('You blocked @' + person.handle + '. Unblock them to send messages.'); return; }
    const chat = chats[personId] || (chats[personId] = { messages: [], unread: 0 });
    A.openSheet({
      label: 'Chat with ' + person.name,
      className: 'chat-sheet',
      build(panel, api) {
        openChatId = personId;
        chat.unread = 0; save(); changed();
        const list = h('div', { class: 'chat-list', 'aria-live': 'polite' });
        const typing = h('div', { class: 'chat-typing', hidden: true }, h('span'), h('span'), h('span'));
        const body = h('div', { class: 'sheet-body chat-body' }, list, typing);
        const input = h('input', { type: 'text', class: 'comment-input', placeholder: 'Message ' + person.name + '…', maxlength: '1000', 'aria-label': 'Message', enterkeyhint: 'send', 'data-autofocus': '' });
        const send = h('button', { type: 'submit', class: 'btn btn-primary btn-send', disabled: true }, 'Send');
        input.addEventListener('input', () => { send.disabled = !input.value.trim(); });
        const mic = A.recordVoice ? h('button', { type: 'button', class: 'btn btn-outline btn-send mic-btn', 'aria-label': 'Record voice message' }, '\ud83c\udf99\ufe0f') : null;
        const form = h('form', { class: 'comment-form', autocomplete: 'off' }, input, mic, send);
        if (mic) mic.addEventListener('click', () => {
          A.recordVoice(form, (audio) => {
            addMessage(personId, 'me', '', { audio });
            setTimeout(() => { if (document.contains(body)) { typing.hidden = false; scroll(); } }, 600);
            setTimeout(() => { typing.hidden = true; if (A.isBlocked(personId)) return; const r = personId === 'a-ai' ? 'I cannot listen to voice notes yet, but I can read text.' : pick(['Got your voice note, thanks!', 'Love hearing your voice \ud83d\ude04', 'Listening now. I will reply properly soon.']); if (document.contains(body) && openChatId === personId) addMessage(personId, personId, r); else A.receiveMessage(personId, r); }, 2200);
          });
        });

        const scroll = () => { body.scrollTop = body.scrollHeight; };
        function paint() {
          list.replaceChildren(...(chat.messages.length ? chat.messages.map((m) => h('div', { class: 'bubble-row ' + (m.from === 'me' ? 'mine' : 'theirs') },
            h('div', { class: 'bubble' }, m.audio && A.audioPlayer ? A.audioPlayer(m.audio) : null, m.text ? h('span', { class: 'bubble-text' }, A.richText(m.text)) : null, h('time', { class: 'bubble-time', datetime: m.date, text: A.ago(new Date(m.date)) }))))
            : [h('p', { class: 'comment-empty', text: 'No messages yet. Say hello to ' + person.name + '.' })]));
          scroll();
        }
        const onMsg = (e) => {
          if (!document.contains(body)) { document.removeEventListener('chat:message', onMsg); return; }
          if (e.detail.personId === personId) { chat.unread = 0; save(); changed(); paint(); }
        };
        document.addEventListener('chat:message', onMsg);

        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const text = input.value.trim();
          if (!text) return;
          input.value = ''; send.disabled = true;
          addMessage(personId, 'me', text);
          // simulated reply: typing indicator, then the message
          setTimeout(() => { if (document.contains(body)) { typing.hidden = false; scroll(); } }, 600);
          setTimeout(() => {
            typing.hidden = true;
            if (A.isBlocked(personId)) return;
            const reply = personId === 'a-ai' && A.aiAnswerText ? A.aiAnswerText(text) : replyFor(personId, text);
            if (document.contains(body) && openChatId === personId) addMessage(personId, personId, reply);
            else A.receiveMessage(personId, reply);
          }, 1700 + Math.random() * 1200);
        });

        const header = h('div', { class: 'sheet-head chat-head' },
          h('button', { type: 'button', class: 'chat-who', onclick: () => A.openProfile(personId), 'aria-label': 'Open profile of ' + person.name }, A.avatar(person), h('span', { class: 'chat-name', text: person.name })),
          A.startCall && personId !== 'a-ai' ? h('div', { class: 'chat-calls', onpointerdown: (e) => e.stopPropagation() },
            h('button', { type: 'button', class: 'call-btn', 'aria-label': 'Voice call', onclick: () => A.startCall(personId, false) }, '\ud83d\udcde'),
            h('button', { type: 'button', class: 'call-btn', 'aria-label': 'Video call', onclick: () => A.startCall(personId, true) }, '\ud83c\udfa5')) : null);
        panel.append(header, body, form);
        paint();

        // clear "open chat" state when this sheet goes away
        const watcher = new MutationObserver(() => { if (!document.contains(panel)) { if (openChatId === personId) openChatId = null; watcher.disconnect(); } });
        watcher.observe(document.body, { childList: true });
      }
    });
  }
  A.openChat = openChat;

  /* ---------- new message picker ---------- */
  function openNewMessage() {
    A.openSheet({
      label: 'New message',
      className: 'saved-sheet',
      build(panel, api) {
        const input = h('input', { type: 'search', class: 'search-input new-msg-search', placeholder: 'Search people', 'aria-label': 'Search people', 'data-autofocus': '' });
        const list = h('div', { class: 'saved-list' });
        function paint() {
          const q = input.value.trim().toLowerCase();
          const rows = Object.values(people).filter((p) => p.id !== 'me' && !A.isBlocked(p.id) && (!q || (p.name + ' ' + p.handle).toLowerCase().includes(q)));
          list.replaceChildren(...rows.map((p) => h('div', { class: 'saved-row' },
            h('button', { type: 'button', class: 'saved-open', onclick: () => { api.close(); setTimeout(() => openChat(p.id), 80); } },
              A.avatar(p, 'avatar-md'), h('span', { class: 'saved-main' }, h('strong', { text: p.name }), h('span', { class: 'saved-text', text: '@' + p.handle }))))));
          if (!rows.length) list.replaceChildren(h('p', { class: 'comment-empty', text: 'No one found.' }));
        }
        input.addEventListener('input', paint);
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'New message' })), h('div', { class: 'sheet-body' }, input, h('div', { style: 'height:.6rem' }), list));
        paint();
      }
    });
  }

  /* ---------- inbox ---------- */
  function openInbox() {
    A.openSheet({
      label: 'Messages',
      className: 'saved-sheet',
      build(panel) {
        const list = h('div', { class: 'saved-list' });
        const empty = h('p', { class: 'comment-empty', text: 'No conversations yet. Start one with the New message button.' });
        function paint() {
          const rows = Object.entries(chats).filter(([id, c]) => people[id] && !A.isBlocked(id) && c.messages.length)
            .sort((a, b) => new Date(last(b[1]).date) - new Date(last(a[1]).date));
          empty.hidden = rows.length > 0;
          list.replaceChildren(...rows.map(([id, c]) => {
            const p = people[id]; const m = last(c);
            return h('div', { class: 'saved-row' },
              h('button', { type: 'button', class: 'saved-open', onclick: () => openChat(id) },
                A.avatar(p, 'avatar-md'),
                h('span', { class: 'saved-main' },
                  h('strong', { text: p.name }),
                  h('span', { class: 'saved-text' + (c.unread ? ' unread-text' : ''), text: (m.from === 'me' ? 'You: ' : '') + (m.text || (m.audio ? '\ud83c\udf99\ufe0f Voice message' : '')) }),
                  h('span', { class: 'profile-post-time', text: A.ago(new Date(m.date)) })),
                c.unread ? h('span', { class: 'menu-badge', text: String(c.unread) }) : null));
          }));
        }
        const repaint = () => { if (!document.contains(list)) document.removeEventListener('chats:changed', repaint); else paint(); };
        document.addEventListener('chats:changed', repaint);
        const newBtn = h('button', { type: 'button', class: 'btn btn-primary btn-small new-msg-btn', onclick: openNewMessage }, '+ New message');
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Messages' })), h('div', { class: 'sheet-body' }, h('div', { class: 'inbox-top' }, newBtn), list, empty));
        paint();
      }
    });
  }
  A.openInbox = openInbox;
})();
