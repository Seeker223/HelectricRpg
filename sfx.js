/* Sound effects: rising chime for Incrementor, falling tone for Decrementor, dark drone for DMG. */
(function () {
  let ctx;
  const on = () => { try { return JSON.parse(localStorage.getItem('need.sfx') || 'true') !== false; } catch (e) { return true; } };
  function ac() { try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch (e) { return null; } }
  function tone(c, f0, f1, t0, dur, type, vol) {
    const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  const play = {
    up(c) { const t = c.currentTime; tone(c, 520, 780, t, .14, 'sine', .22); tone(c, 780, 1170, t + .09, .2, 'triangle', .2); },
    down(c) { const t = c.currentTime; tone(c, 420, 190, t, .22, 'sawtooth', .12); tone(c, 300, 120, t + .08, .25, 'sine', .22); },
    scary(c) {
      const t = c.currentTime;
      tone(c, 98, 52, t, 1.1, 'sawtooth', .2); tone(c, 103.5, 55, t, 1.1, 'sawtooth', .16); tone(c, 466, 440, t + .05, .9, 'square', .05);
      tone(c, 1400, 300, t, .5, 'sine', .08);
      const n = c.createBuffer(1, c.sampleRate * .6, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = .25; s.buffer = n; s.connect(f).connect(g).connect(c.destination); s.start(t);
    },
  };
  function fire(kind) { if (!on()) return; const c = ac(); if (c) play[kind](c); }
  window.NeedSfx = { play: fire };
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t.closest) return;
    if (t.closest('.dmg-chip, .dmg-strap, [class*="dmg-"][class*="btn"]')) return fire('scary');
    if (t.closest('.act-dislike')) return fire('down');
    if (t.closest('.act-like')) return fire('up');
  }, true);
})();
