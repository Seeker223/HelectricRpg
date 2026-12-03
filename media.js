/*
 * Media: video posts, voice posts and voice messages.
 * Files are kept in this device's IndexedDB (localStorage is too small for video).
 * Exposes A.media, A.audioPlayer, A.recordVoice.
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A) return;
  const { h, toast, posts } = A;
  const MAX_VIDEO = 60 * 1024 * 1024;
  const urls = {};
  const mmss = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  /* ---------- tiny IndexedDB blob store ---------- */
  let dbp = null;
  const db = () => dbp || (dbp = new Promise((res, rej) => {
    if (!window.indexedDB) { rej(new Error('no idb')); return; }
    const r = indexedDB.open('need-media', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('blobs');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = (mode, fn) => db().then((d) => new Promise((res, rej) => { const t = d.transaction('blobs', mode); const rq = fn(t.objectStore('blobs')); t.oncomplete = () => res(rq && rq.result); t.onerror = () => rej(t.error); }));
  const media = {
    async put(blob) { const id = 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); await tx('readwrite', (s) => s.put(blob, id)); urls[id] = URL.createObjectURL(blob); return id; },
    async url(id) { if (urls[id]) return urls[id]; const b = await tx('readonly', (s) => s.get(id)); if (!b) return null; return (urls[id] = URL.createObjectURL(b)); },
    async del(id) { if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; } try { await tx('readwrite', (s) => s.delete(id)); } catch (_) { /* ignore */ } }
  };
  A.media = media;

  /* ---------- audio player (posts and chat) ---------- */
  let playingAudio = null;
  function audioPlayer(a) {
    const bars = h('div', { class: 'wave' });
    let seed = 0; for (const ch of a.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    for (let i = 0; i < 28; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; bars.append(h('i', { style: 'height:' + (20 + (seed % 80)) + '%' })); }
    const btn = h('button', { type: 'button', class: 'ap-btn', 'aria-label': 'Play voice message' }, '▶');
    const time = h('span', { class: 'ap-time', text: mmss(a.dur) });
    let el = null;
    const root = h('div', { class: 'audio-player' }, btn, bars, time);
    const paintProg = (f) => [...bars.children].forEach((b, i) => b.classList.toggle('done', i / bars.children.length < f));
    btn.addEventListener('click', async () => {
      if (!el) {
        const src = await media.url(a.id);
        if (!src) { toast('This recording is no longer on this device'); return; }
        el = new Audio(src);
        el.addEventListener('timeupdate', () => { paintProg(el.currentTime / (el.duration || a.dur || 1)); time.textContent = mmss(el.currentTime); });
        el.addEventListener('ended', () => { btn.textContent = '▶'; paintProg(0); time.textContent = mmss(a.dur); });
        el.addEventListener('pause', () => { btn.textContent = '▶'; });
        el.addEventListener('play', () => { btn.textContent = '⏸'; });
      }
      if (el.paused) { if (playingAudio && playingAudio !== el) playingAudio.pause(); playingAudio = el; el.play().catch(() => toast('Could not play this audio')); } else el.pause();
    });
    bars.addEventListener('click', (e) => { if (!el) return; const r = bars.getBoundingClientRect(); el.currentTime = ((e.clientX - r.left) / r.width) * (el.duration || a.dur || 0); });
    return root;
  }
  A.audioPlayer = audioPlayer;

  /* ---------- recorder ---------- */
  function recordVoice(mount, onDone) {
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast('Voice recording is not supported here'); return; }
    if (mount.querySelector('.recorder')) return;
    navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
      const chunks = []; const rec = new MediaRecorder(stream); let t0 = Date.now(); let cancelled = false;
      const time = h('span', { class: 'rec-time', text: '0:00' });
      const stop = h('button', { type: 'button', class: 'btn btn-primary btn-small', 'aria-label': 'Stop and send' }, '■ Done');
      const cancel = h('button', { type: 'button', class: 'btn btn-outline btn-small', 'aria-label': 'Cancel recording' }, 'Cancel');
      const bar = h('div', { class: 'recorder' }, h('i', { class: 'rec-dot' }), time, h('span', { class: 'rec-hint', text: 'Recording…' }), cancel, stop);
      mount.prepend(bar);
      const iv = setInterval(() => { const s = (Date.now() - t0) / 1000; time.textContent = mmss(s); if (s >= 120) stop.click(); }, 250);
      const cleanup = () => { clearInterval(iv); stream.getTracks().forEach((t) => t.stop()); bar.remove(); };
      rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = async () => {
        const dur = (Date.now() - t0) / 1000; cleanup();
        if (cancelled || dur < 0.5) { if (!cancelled) toast('Too short. Hold on a little longer.'); return; }
        try { const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); const id = await media.put(blob); onDone({ id, dur }); }
        catch (_) { toast('Could not save the recording on this device'); }
      };
      stop.addEventListener('click', () => { if (rec.state !== 'inactive') rec.stop(); });
      cancel.addEventListener('click', () => { cancelled = true; if (rec.state !== 'inactive') rec.stop(); });
      rec.start();
    }).catch(() => toast('Microphone access was blocked. Allow it in your browser settings.'));
  }
  A.recordVoice = recordVoice;

  /* ---------- video helpers ---------- */
  function probeVideo(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file); const v = document.createElement('video');
      v.preload = 'metadata'; v.muted = true; v.playsInline = true; v.src = url;
      const fail = () => { URL.revokeObjectURL(url); rej(new Error('bad video')); };
      v.onerror = fail;
      v.onloadeddata = () => {
        const dur = v.duration || 0;
        const grab = () => { try { const c = document.createElement('canvas'); const k = Math.min(1, 360 / v.videoWidth); c.width = Math.max(1, v.videoWidth * k); c.height = Math.max(1, v.videoHeight * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res({ dur, poster: c.toDataURL('image/jpeg', 0.6), w: v.videoWidth, h: v.videoHeight }); } catch (_) { URL.revokeObjectURL(url); res({ dur, poster: null }); } };
        v.onseeked = grab; try { v.currentTime = Math.min(0.5, dur / 2); } catch (_) { grab(); }
      };
    });
  }

  /* ---------- composer: Video and Voice chips (wraps the existing extras) ---------- */
  const prevExtras = A.composerExtras;
  A.composerExtras = (ctx) => {
    const base = prevExtras ? prevExtras(ctx) : null;
    let video = null; let audio = null;
    const vfile = h('input', { type: 'file', accept: 'video/*', class: 'sr-only', id: 'post-video' });
    const vBtn = h('label', { class: 'chip', for: 'post-video' }, '🎬 Video');
    const aBtn = h('button', { type: 'button', class: 'chip' }, '🎙️ Voice');
    const holder = h('div', { class: 'media-holder' });
    const node = h('div', { class: 'ext' }, h('div', { class: 'chips' }, vBtn, aBtn), vfile, holder);
    const clear = (kind) => { const m = kind === 'video' ? video : audio; if (m) media.del(m.id); if (kind === 'video') video = null; else audio = null; paint(); ctx.onChange(); };
    function paint() {
      holder.replaceChildren(
        video ? h('div', { class: 'media-chip' }, video.poster ? h('img', { src: video.poster, alt: '' }) : null, h('span', { text: '🎬 Video · ' + mmss(video.dur) }), h('button', { type: 'button', 'aria-label': 'Remove video', onclick: () => clear('video') }, '×')) : null,
        audio ? h('div', { class: 'media-chip' }, A.audioPlayer(audio), h('button', { type: 'button', 'aria-label': 'Remove voice message', onclick: () => clear('audio') }, '×')) : null);
      vBtn.classList.toggle('on', !!video); aBtn.classList.toggle('on', !!audio);
    }
    vfile.addEventListener('change', async () => {
      const f = vfile.files && vfile.files[0]; vfile.value = ''; if (!f) return;
      if (f.size > MAX_VIDEO) { toast('That video is too big. Keep it under 60 MB.'); return; }
      toast('Preparing video…');
      try {
        const info = await probeVideo(f); if (info.dur > 180) { toast('Videos can be up to 3 minutes long.'); return; }
        const id = await media.put(f); if (video) media.del(video.id);
        video = { id, dur: info.dur, poster: info.poster, w: info.w, h: info.h }; paint(); ctx.onChange();
      } catch (_) { toast('That video could not be read'); }
    });
    aBtn.addEventListener('click', () => { if (audio) { clear('audio'); return; } recordVoice(holder, (a) => { audio = a; paint(); ctx.onChange(); }); });
    return {
      node: h('div', null, node, base ? base.node : null),
      valid: () => (base ? base.valid() : true),
      hasContent: () => !!(video || audio),
      data: () => Object.assign({}, base ? base.data() : {}, video ? { video } : {}, audio ? { audio } : {})
    };
  };

  /* ---------- feed: render video and voice posts ---------- */
  let playingVideo = null;
  async function decorate(p) {
    if (!p || !p.el || (!p.video && !p.audio) || p.el.querySelector('.Post_media')) return;
    const box = h('div', { class: 'Post_media' });
    const anchor = p.el.querySelector('.Post_pic') || p.el.querySelector('.icon');
    p.el.insertBefore(box, anchor.classList && anchor.classList.contains('icon') ? anchor : anchor);
    if (p.audio) box.append(A.audioPlayer(p.audio));
    if (p.video) {
      const src = await media.url(p.video.id);
      if (!src) { box.append(h('p', { class: 'status-note', text: 'This video is no longer on this device.' })); return; }
      const v = h('video', { controls: true, playsinline: true, preload: 'metadata', poster: p.video.poster || '', src });
      v.addEventListener('play', () => { if (playingVideo && playingVideo !== v) playingVideo.pause(); playingVideo = v; });
      box.append(h('div', { class: 'video-wrap' }, v, h('span', { class: 'video-dur', text: mmss(p.video.dur) })));
      if ('IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting && !v.paused) v.pause(); }), { threshold: 0.25 }).observe(v);
    }
  }
  Object.values(posts).forEach(decorate);
  document.addEventListener('post:added', (e) => decorate(posts[e.detail.id]));
  document.addEventListener('post:removed', (e) => { const detail = e.detail || {}; if (detail.preserveMedia) return; const d = detail.media; if (d) d.forEach((id) => media.del(id)); });
})();
