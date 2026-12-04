/* Welcome / splash screen: neon Virtualverse skyline, logo, intro slides, Get Started / Log In. */
(function () {
  const A = window.NeedApp; if (!A) return;
  let session = null; try { session = JSON.parse(localStorage.getItem('need.session') || 'null'); } catch (e) {}
  if (session) return;
  const mk = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const NS = 'http://www.w3.org/2000/svg';
  const SLIDES = [
    ['Welcome to the', 'VIRTUALVERSE', 'Every connection has energy.'],
    ['Pick your', 'POWER', 'Incrementor, Decrementor or Necromancer. Each one changes how Hender works.'],
    ['Send a', 'GOLDLIKE', 'The rare like that means the most. Back the people who matter.'],
    ['Go into the', 'DEEP FEED', 'Delete no mean gone. Necromancers can find what others buried, with consent.'],
    ['Join the', 'GRID', 'Guilds, districts and a whole world that grows with your connections.'],
  ];
  function sky() {
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'wl-sky'); svg.setAttribute('viewBox', '0 0 400 560'); svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let x = -10, out = '<defs><filter id="wlg" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter><linearGradient id="wlb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1245"/><stop offset="1" stop-color="#0a0614"/></linearGradient></defs>';
    out += '<polygon points="220,10 165,200 207,200 150,420 255,170 212,170" fill="#ff3dbb" filter="url(#wlg)" opacity=".9"/><polygon points="220,10 165,200 207,200 150,420 255,170 212,170" fill="#ffd1f0" opacity=".85"/>';
    while (x < 410) {
      const w = 22 + rnd() * 34, h = 190 + rnd() * 330 * (1 - Math.abs(x - 200) / 300), y = 560 - h;
      out += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#wlb)" stroke="#6b2a9e" stroke-opacity=".5" stroke-width=".6"/>`;
      for (let wy = y + 8; wy < 556; wy += 11) for (let wx = x + 4; wx < x + w - 4; wx += 7) if (rnd() > .5) out += `<rect x="${wx}" y="${wy}" width="3" height="4" fill="${rnd() > .5 ? '#ff4fc8' : '#4fb4ff'}" opacity="${(.4 + rnd() * .6).toFixed(2)}"/>`;
      x += w + 2 + rnd() * 4;
    }
    svg.innerHTML = out; return svg;
  }
  const el = mk('div', 'wl'); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Welcome to Helectric Hender');
  const logo = mk('img', 'wl-logo'); logo.src = 'assets/helectric_hh_logo_only.png'; logo.alt = 'hh!';
  const brand = mk('div', 'wl-brand', 'HELECTRIC HENDER'), tag = mk('div', 'wl-tag', 'POWERING HUMAN CONNECTIONS.');
  const clip = mk('div', 'wl-clip'); const slides = mk('div', 'wl-slides'); clip.append(slides);
  SLIDES.forEach(([a, b, c], i) => { const s = mk('div', 'wl-slide'); s.append(mk('div', 'wl-s1', a), mk('div', 'wl-s2', b), mk('div', 'wl-s3', c)); slides.append(s); });
  const dots = mk('div', 'wl-dots'); SLIDES.forEach((_, i) => { const d = mk('button', 'wl-dot'); d.type = 'button'; d.setAttribute('aria-label', 'Slide ' + (i + 1)); d.addEventListener('click', () => go(i)); dots.append(d); });
  const start = mk('button', 'wl-btn wl-primary', 'Get Started'), login = mk('button', 'wl-btn wl-ghost', 'Log In'); start.type = login.type = 'button';
  el.append(sky(), mk('div', 'wl-haze'), logo, brand, tag, clip, mk('div', 'wl-actions'), dots);
  el.querySelector('.wl-actions').append(start, login);
  let cur = 0;
  function go(i) { cur = Math.max(0, Math.min(SLIDES.length - 1, i)); slides.style.transform = 'translateX(' + (-cur * 100) + '%)'; dots.querySelectorAll('.wl-dot').forEach((d, n) => d.classList.toggle('on', n === cur)); }
  let x0 = null; el.addEventListener('pointerdown', (e) => { x0 = e.clientX; }); el.addEventListener('pointerup', (e) => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1)); });
  function close(tab) {
    el.classList.add('out'); setTimeout(() => el.remove(), 350);
    const tabs = document.querySelectorAll('.auth-tab'); if (tabs[tab]) tabs[tab].click();
  }
  start.addEventListener('click', () => close(1)); login.addEventListener('click', () => close(0));
  document.body.append(el); go(0); requestAnimationFrame(() => el.classList.add('in'));
  document.addEventListener('session:start', () => { if (el.isConnected) el.remove(); });
})();
