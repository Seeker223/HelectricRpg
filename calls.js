/*
 * Calls: voice and video calls (front-end simulation).
 * Your own microphone and camera are real (permission asked); the other person is simulated.
 * Call history is saved on this device ("need.calls"); outgoing calls also leave a line in the chat.
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A) return;
  const { h, store, toast, people } = A;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const mmss = (s) => { s = Math.max(0, Math.round(s)); const hh = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); return (hh ? hh + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const log = store.get('calls', []);
  const saveLog = () => { log.length = Math.min(log.length, 50); store.set('calls', log); document.dispatchEvent(new CustomEvent('calls:changed')); };
  let active = null;

  /* ---------- ringtone (Web Audio, no files) ---------- */
  let actx = null; let ringTimer = 0;
  function ringStart(incoming) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
      const beep = () => {
        const t = actx.currentTime;
        [[440, 0], [480, 0]].forEach(([f]) => { const o = actx.createOscillator(); const g = actx.createGain(); o.frequency.value = incoming ? f * 1.5 : f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.05); g.gain.setValueAtTime(0.12, t + 0.9); g.gain.exponentialRampToValueAtTime(0.0001, t + 1); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 1.05); });
        if (incoming && navigator.vibrate) try { navigator.vibrate([400, 200, 400]); } catch (_) { /* ignore */ }
      };
      beep(); ringTimer = setInterval(beep, 3000);
    } catch (_) { /* audio blocked */ }
  }
  const ringStop = () => { clearInterval(ringTimer); ringTimer = 0; };
  function chirp(f) { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(); const g = actx.createGain(); o.frequency.value = f; g.gain.value = 0.08; o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 0.12); } catch (_) { /* ignore */ } }

  /* ---------- history ---------- */
  function record(entry) {
    log.unshift(Object.assign({ id: 'k' + Date.now().toString(36), at: new Date().toISOString() }, entry)); saveLog();
    const txt = (entry.video ? '🎥 Video call' : '📞 Voice call') + (entry.dur ? ' · ' + mmss(entry.dur) : entry.dir === 'missed' ? ' · Missed' : entry.dir === 'declined' ? ' · Declined' : ' · No answer');
    if (A.addChatMessage && people[entry.who]) A.addChatMessage(entry.who, entry.dir === 'in' || entry.dir === 'missed' ? entry.who : 'me', txt);
    if (A.award && entry.dur > 10) A.award(5, 'Call', 'calls');
  }

  /* ---------- call screen ---------- */
  function startCall(personId, video, incoming) {
    const person = people[personId];
    if (!person || personId === 'me') return;
    if (active) { toast('You are already on a call'); return; }
    if (A.isBlocked(personId)) { toast('You blocked @' + person.handle + '. Unblock them to call.'); return; }
    const opener = document.activeElement;
    A.closeAllSheets();
    let state = incoming ? 'ringing-in' : 'calling';
    let stream = null; let muted = false; let camOff = false; let speaker = true; let facing = 'user'; let secs = 0; let tick = 0; let timers = []; let done = false;
    const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };

    const status = h('p', { class: 'call-status' });
    const name = h('h2', { class: 'call-name', text: person.name });
    const remote = h('div', { class: 'call-remote' }, h('div', { class: 'call-pulse' }, A.avatar(person, 'avatar-xl')));
    const local = h('video', { class: 'call-local', muted: true, autoplay: true, playsinline: true, hidden: true });
    const mk = (cls, label, txt, fn) => h('button', { type: 'button', class: 'call-ctl ' + cls, 'aria-label': label, 'aria-pressed': 'false', onclick: fn }, txt);
    const bMute = mk('', 'Mute', '🎙️', () => { muted = !muted; stream && stream.getAudioTracks().forEach((t) => { t.enabled = !muted; }); bMute.classList.toggle('on', muted); bMute.setAttribute('aria-pressed', String(muted)); bMute.textContent = muted ? '🔇' : '🎙️'; chirp(muted ? 300 : 500); });
    const bSpk = mk('', 'Speaker', '🔊', () => { speaker = !speaker; bSpk.classList.toggle('on', !speaker); bSpk.setAttribute('aria-pressed', String(!speaker)); bSpk.textContent = speaker ? '🔊' : '🔈'; });
    const bCam = mk('', 'Camera', '📷', async () => {
      if (!stream || !stream.getVideoTracks().length) { await getMedia(true); return; }
      camOff = !camOff; stream.getVideoTracks().forEach((t) => { t.enabled = !camOff; }); bCam.classList.toggle('on', camOff); bCam.setAttribute('aria-pressed', String(camOff)); local.hidden = camOff;
    });
    const bFlip = mk('', 'Flip camera', '🔄', async () => { facing = facing === 'user' ? 'environment' : 'user'; if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; } await getMedia(true); });
    const bEnd = mk('end', 'End call', '📵', () => end(state === 'connected' ? 'ended' : state === 'ringing-in' ? 'declined' : 'cancelled'));
    const bAcc = mk('accept', 'Accept call', '📞', () => connect());
    const controls = h('div', { class: 'call-controls' });
    const screen = h('div', { class: 'call-screen' + (video ? ' is-video' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Call with ' + person.name }, remote, local, h('div', { class: 'call-top' }, name, status), controls);
    screen.style.zIndex = '3000';
    document.body.append(screen);
    requestAnimationFrame(() => screen.classList.add('open'));

    async function getMedia(wantVideo) {
      try {
        if (!navigator.mediaDevices) throw new Error('none');
        stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: wantVideo ? { facingMode: facing } : false });
        stream.getAudioTracks().forEach((t) => { t.enabled = !muted; });
        if (stream.getVideoTracks().length) { local.srcObject = stream; local.hidden = false; local.play().catch(() => {}); }
      } catch (_) { toast(wantVideo ? 'Camera or microphone is blocked. The call continues without it.' : 'Microphone is blocked. They will not hear you.'); }
    }
    function paintControls() {
      const row = state === 'ringing-in' ? [bEnd, bAcc] : state === 'connected' ? (video ? [bMute, bCam, bFlip, bSpk, bEnd] : [bMute, bSpk, bEnd]) : [bEnd];
      controls.replaceChildren(...row);
      if (state === 'ringing-in') { status.textContent = (video ? 'Incoming video call' : 'Incoming voice call') + '…'; }
    }
    function connect() {
      ringStop(); state = 'connected'; chirp(660); remote.classList.add('live');
      if (video) { remote.classList.add('vid'); }
      getMedia(video).then(() => {});
      status.textContent = '0:00';
      tick = setInterval(() => { secs++; status.textContent = mmss(secs); if (secs % 3 === 0) remote.classList.toggle('talk', Math.random() < 0.6); }, 1000);
      paintControls();
    }
    function end(how) {
      if (done) return; done = true; ringStop(); clearInterval(tick); timers.forEach(clearTimeout);
      if (stream) stream.getTracks().forEach((t) => t.stop());
      local.srcObject = null;
      if (how === 'ended') record({ who: personId, dir: incoming ? 'in' : 'out', video, dur: secs });
      else if (how === 'declined') record({ who: personId, dir: 'declined', video });
      else if (how === 'missed') record({ who: personId, dir: 'missed', video });
      else if (how === 'noanswer') record({ who: personId, dir: 'noanswer', video });
      else if (how === 'cancelled') record({ who: personId, dir: 'noanswer', video });
      chirp(250);
      status.textContent = how === 'ended' ? 'Call ended · ' + mmss(secs) : how === 'noanswer' ? 'No answer' : how === 'declined' ? 'Declined' : how === 'missed' ? 'Missed call' : 'Cancelled';
      controls.replaceChildren();
      window.removeEventListener('keydown', onKey); active = null;
      setTimeout(() => { screen.classList.remove('open'); setTimeout(() => screen.remove(), 250); if (opener && opener.focus) try { opener.focus({ preventScroll: true }); } catch (_) { /* ignore */ } }, 900);
    }
    const onKey = (e) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); bEnd.click(); } };
    window.addEventListener('keydown', onKey);
    active = { end };

    paintControls();
    if (incoming) { ringStart(true); later(() => { if (state === 'ringing-in') end('missed'); }, 30000); }
    else {
      status.textContent = 'Calling…'; ringStart(false);
      later(() => { if (state !== 'calling') return; if (Math.random() < 0.88) connect(); else end('noanswer'); }, 3500 + Math.random() * 2500);
    }
  }
  A.startCall = startCall;

  /* ---------- incoming call simulation ---------- */
  function simulateIncoming(personId, video) {
    const id = personId || pick(Object.keys(people).filter((i) => /^t\d+$/.test(i) && !A.isBlocked(i)));
    if (!id || active) return;
    startCall(id, !!video, true);
  }
  A.simulateIncomingCall = simulateIncoming;
  (function schedule() {
    setTimeout(() => {
      if (A.settings && A.settings.activity && !document.hidden && !active && !document.querySelector('.sheet-backdrop') && Math.random() < 0.6) simulateIncoming(null, Math.random() < 0.4);
      schedule();
    }, 240000 + Math.random() * 240000);
  })();

  /* ---------- history sheet ---------- */
  function openCallHistory() {
    A.openSheet({
      label: 'Call history',
      className: 'saved-sheet',
      build(panel, api) {
        const list = h('div', { class: 'saved-list' });
        const icon = (k) => (k.dir === 'out' ? '↗️' : k.dir === 'in' ? '↙️' : '❌');
        const label = (k) => (k.dir === 'out' ? 'Outgoing' : k.dir === 'in' ? 'Incoming' : k.dir === 'declined' ? 'Declined' : k.dir === 'missed' ? 'Missed' : 'No answer') + (k.dur ? ' · ' + mmss(k.dur) : '');
        const rows = log.filter((k) => people[k.who]);
        list.replaceChildren(...(rows.length ? rows.map((k) => h('div', { class: 'saved-row' },
          h('div', { class: 'saved-open' }, A.avatar(people[k.who], 'avatar-md'),
            h('span', { class: 'saved-main' }, h('strong', { text: people[k.who].name }), h('span', { class: 'saved-text', text: icon(k) + ' ' + (k.video ? 'Video' : 'Voice') + ' · ' + label(k) }), h('span', { class: 'profile-post-time', text: A.ago(new Date(k.at)) }))),
          h('button', { type: 'button', class: 'call-btn', 'aria-label': 'Call back', onclick: () => { api.close(); setTimeout(() => startCall(k.who, k.video), 100); } }, k.video ? '🎥' : '📞'))) : [h('p', { class: 'comment-empty', text: 'No calls yet. Open a chat or a profile to start one.' })]));
        const clear = rows.length ? h('button', { type: 'button', class: 'btn btn-outline btn-small', onclick: () => { log.length = 0; saveLog(); api.close(); toast('Call history cleared'); } }, 'Clear history') : null;
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Call history' })), h('div', { class: 'sheet-body' }, list, clear));
      }
    });
  }
  A.openCallHistory = openCallHistory;
  A.menuExtras.push({ label: '📞 Call history', count: () => log.length, fn: openCallHistory });

  /* call buttons on profiles */
  const prevExtras = A.profileExtras;
  A.profileExtras = (person) => {
    const base = prevExtras ? prevExtras(person) : null;
    if (person.id === 'me' || person.id === 'a-ai') return base;
    const box = base || h('div', { class: 'profile-extras' });
    box.append(h('button', { type: 'button', class: 'link-btn', onclick: () => startCall(person.id, false) }, '📞 Call'), h('button', { type: 'button', class: 'link-btn', onclick: () => startCall(person.id, true) }, '🎥 Video'));
    return box;
  };
})();
