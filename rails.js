/*
 * Rail modes: tap the Helectric logo to switch the rail circles between people and
 * useful tools. In tools mode each circle is a shortcut (new post, Need AI, search, rooms...).
 * Press and hold a tool circle to see what it does. Tap the logo again to go back to people.
 */
(() => {
  'use strict';
  const A = window.NeedApp; const O = window.Offrolling;
  if (!A || !O) return;
  const { h, store, toast } = A;
  const topRail = document.getElementById('topRail');
  const logo = topRail && topRail.querySelector('.helectric');
  if (!logo) return;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const call = (n) => () => { const f = A[n]; if (typeof f === 'function') f(); else toast('That is not available yet'); };
  const composerWith = (label) => () => { A.openPostComposer && A.openPostComposer(false); setTimeout(() => { const c = [...document.querySelectorAll('.chip')].find((x) => x.textContent.includes(label)); if (c) c.click(); }, 450); };
  const toggleTheme = () => { const dark = document.documentElement.getAttribute('data-theme') === 'dark'; A.setTheme && A.setTheme(dark ? 'light' : 'dark'); };

  const P = {
    post: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
    status: '<path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/>',
    ai: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.35-4.35"/>',
    bell: '<path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/>',
    msg: '<path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>',
    mic: '<path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/><path d="M19 10v2a7 7 0 01-14 0v-2M12 19v4M8 23h8"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1" fill="currentColor"/>',
    orbit: '<ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-30 12 12)"/><circle cx="12" cy="12" r="2.6"/>',
    layers: '<path d="M12 2l10 5-10 5L2 7z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>',
    bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/>',
    phone: '<path d="M22 16.92v3a2 2 0 01-2.18 2 19.8 19.8 0 01-8.63-3.07 19.5 19.5 0 01-6-6A19.8 19.8 0 012.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.12.96.36 1.9.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0122 16.92z"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0z"/><path d="M17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3"/>',
    smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><circle cx="9" cy="9.2" r=".9" fill="currentColor"/><circle cx="15" cy="9.2" r=".9" fill="currentColor"/>',
    user: '<path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    sliders: '<path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    moon: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 000 18z" fill="currentColor"/>',
    chart: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
    hourglass: '<path d="M6 2h12M6 22h12"/><path d="M7 2v4a5 5 0 002 4l3 2-3 2a5 5 0 00-2 4v4M17 2v4a5 5 0 01-2 4l-3 2 3 2a5 5 0 012 4v4"/>'
  };
  const TOOLS = [
    { g: 'post', label: 'New post', hint: 'Write and publish a post', run: () => A.openPostComposer && A.openPostComposer(false) },
    { g: 'status', label: 'Add status', hint: 'Share a photo or text for 24 hours', run: call('openStatusComposer') },
    { g: 'ai', label: 'Need AI', hint: 'Your assistant for writing and help', run: call('openAI') },
    { g: 'today', label: 'Today', hint: 'Your day at a glance', run: call('openToday') },
    { g: 'search', label: 'Search', hint: 'People, posts and comments', run: () => A.openSearch && A.openSearch() },
    { g: 'bell', label: 'Notifications', hint: 'Likes, comments and followers', run: call('openNotifications') },
    { g: 'msg', label: 'Messages', hint: 'Your inbox and chats', run: call('openInbox') },
    { g: 'mic', label: 'Rooms', hint: 'Live rolling rooms', run: call('openRooms') },
    { g: 'dice', label: 'Spin', hint: 'Roll the rails and meet someone new', run: call('spinLater') },
    { g: 'orbit', label: 'Orbit', hint: 'Your network as orbiting circles', run: call('openOrbit') },
    { g: 'layers', label: 'Collections', hint: 'Your saved bundles', run: call('openCollections') },
    { g: 'bookmark', label: 'Saved', hint: 'Posts you bookmarked', run: call('openSaved') },
    { g: 'phone', label: 'Calls', hint: 'Call history and call back', run: call('openCallHistory') },
    { g: 'trophy', label: 'Achievements', hint: 'XP, level, streak and badges', run: call('openAchievementsLater') },
    { g: 'smile', label: 'Mood', hint: 'Set how you feel for 12 hours', run: call('openMoodPickerLater') },
    { g: 'user', label: 'My profile', hint: 'Your profile and status', run: call('openMyProfile') },
    { g: 'sliders', label: 'Settings', hint: 'Account, theme and privacy', run: call('openSettings') },
    { g: 'moon', label: 'Light / dark', hint: 'Switch the app theme', run: toggleTheme },
    { g: 'chart', label: 'New poll', hint: 'Ask the community a question', run: composerWith('Poll') },
    { g: 'hourglass', label: 'Time capsule', hint: 'Seal a post until later', run: composerWith('Time capsule') }
  ];
  const isDark = () => document.documentElement.getAttribute('data-theme') === 'dark';
  // monochrome: ink circle with a white line icon (light mode), white circle with an ink icon (dark mode)
  const iconSvg = (t) => {
    const bg = isDark() ? '#000000' : '#ffffff'; const fg = isDark() ? '#ffffff' : '#000000'; const ring = isDark() ? '#5a5a5a' : '#d0d0d0';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="' + bg + '" stroke="' + ring + '" stroke-width="3"/><g transform="translate(27 27) scale(1.9)" fill="none" stroke="' + fg + '" color="' + fg + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + P[t.g] + '</g></svg>');
  };
  TOOLS.forEach((t) => { t.svg = () => iconSvg(t); t.icon = ''; });

  /* Third rail: Powers. Shortcuts into everything the new updates added. Ring colour follows your power. */
  const menu = (label) => () => { const r = (A.menuExtras || []).find((x) => x.label.indexOf(label) !== -1); if (r) r.fn(); else toast('That is not available yet'); };
  const page = (n) => () => { if (A.openPage) A.openPage(n); else toast('That is not available yet'); };
  const pw = () => (A.pw ? A.pw.current() : 'Mortal');
  const RING = { Incrementor: '#f5a300', Decrementor: '#00a38c', Necromancer: '#8e24aa', Mortal: '#9e9aa5' };
  const emojiIcon = (t) => {
    const bg = isDark() ? '#000000' : '#ffffff'; const ring = RING[pw()] || '#9e9aa5';
    return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="' + bg + '" stroke="' + ring + '" stroke-width="6"/><text x="50" y="50" font-size="46" text-anchor="middle" dominant-baseline="central">' + t.emoji + '</text></svg>');
  };
  const POWERS = [
    { emoji: '🎲', label: 'My power', hint: 'See or switch your power (test switch)', run: () => A.pw && A.pw.openPowerSwitch() },
    { emoji: '👍', label: 'Goldlike', hint: 'Wallet, earnings and how Goldlike works', run: page('goldlike') },
    { emoji: '🎁', label: 'Wallet', hint: 'Your Goldlikes and quick top-up', run: () => A.pw && A.pw.openWallet() },
    { emoji: '💳', label: 'Payment', hint: 'Buy Goldlikes (demo)', run: page('payment') },
    { emoji: '⚡', label: 'Incrementor', hint: 'Tap-to-boost likes', run: page('incrementor') },
    { emoji: '🧛🏾', label: 'Decrementor', hint: 'Steal a like, give it elsewhere', run: page('decrementor') },
    { emoji: '👁️', label: 'Necromancer', hint: 'See what was deleted', run: page('necromancer') },
    { emoji: '💀', label: 'DMG', hint: 'Deleted Message Graveyard', run: page('dmg') },
    { emoji: '🚪', label: 'The Gate', hint: 'Peek into the archive', run: () => A.openDMG && A.openDMG('gate') },
    { emoji: '📜', label: 'Contracts', hint: 'Grid Contract: every deal in one grid', run: page('contract') },
    { emoji: '🏙️', label: 'VV City', hint: 'Cities, owners and city tax (Day 3)', run: menu('VV City') },
    { emoji: '🛵', label: 'Medium', hint: 'Your Danfo and ride (Day 3)', run: menu('Medium') },
    { emoji: '⚔️', label: 'GTG Grid', hint: 'Grid battles (Day 3)', run: menu('GTG') },
    { emoji: '⛽', label: 'Electric Hender', hint: 'Fuel for your Medium (Day 7)', run: menu('Electric Hender') },
    { emoji: '🛒', label: 'Marketplace', hint: 'Sell your power (Day 7)', run: menu('Marketplace') },
    { emoji: '🔷', label: 'Grid', hint: 'Your GridID, Energy and synchronization', run: () => A.openGrid && A.openGrid() },
    { emoji: '🛡️', label: 'Guilds', hint: 'Join a Guild and see APE Lab', run: () => A.openGuilds && A.openGuilds() },
    { emoji: '🌐', label: 'Virtualverse', hint: 'Enter a Helectric location', run: () => { const l = A.virtualverse && A.virtualverse.locations[0]; if (l) A.virtualverse.enter(l.id); else if (A.openGrid) A.openGrid(); } },
    { emoji: '🧭', label: 'All pages', hint: 'Every Hender page in one place', run: menu('Hender pages') }
  ];
  POWERS.forEach((t) => { t.svg = () => emojiIcon(t); t.icon = ''; });
  const listFor = (mode) => (mode === 'powers' ? POWERS : mode === 'tools' ? TOOLS : null);
  Object.defineProperty(A, 'railTools', { get: () => listFor(A.railMode) || TOOLS, configurable: true });
  const MODES = ['people', 'tools', 'powers'];

  const svg = (t) => t.svg();
  const tiles = () => Array.from({ length: O.total }, (_, i) => O.tile(i));

  function paint(mode) {
    tiles().forEach((tile, i) => {
      const img = tile.querySelector('img'); if (!img) return;
      if (!tile.dataset.src) tile.dataset.src = img.getAttribute('src');
      const L = listFor(mode); const t = L && L[i % L.length];
      if (L) { img.src = svg(t); tile.setAttribute('aria-label', t.label); tile.setAttribute('role', 'button'); tile.classList.add('tool-tile'); }
      else { img.src = tile.dataset.src; tile.removeAttribute('aria-label'); tile.removeAttribute('role'); tile.classList.remove('tool-tile'); }
    });
    logo.classList.toggle('tools-on', mode !== 'people');
    logo.dataset.mode = mode;
    logo.setAttribute('aria-pressed', String(mode !== 'people'));
  }
  function setMode(mode, animate) {
    if (A.railMode === mode && animate !== 'force') return;
    A.railMode = mode; store.set('railMode', mode);
    if (!animate || reduce) { paint(mode); return; }
    tiles().forEach((tile, i) => { tile.animate([{ scale: 1 }, { scale: 0 }, { scale: 1 }], { duration: 480, delay: i * 18, easing: 'ease-in-out' }); });
    setTimeout(() => paint(mode), 240 + 10 * O.total * 0.9);
    // paint each tile at its own midpoint for a staggered flip
    tiles().forEach((tile, i) => { setTimeout(() => { const img = tile.querySelector('img'); if (!img) return; if (!tile.dataset.src) tile.dataset.src = img.getAttribute('src'); const L = listFor(mode); const t = L && L[i % L.length]; if (L) { img.src = svg(t); tile.classList.add('tool-tile'); } else { img.src = tile.dataset.src; tile.classList.remove('tool-tile'); } }, 240 + i * 18); });
  }
  A.setRailMode = (m) => setMode(m, true);
  document.addEventListener('theme:changed', () => { if (A.railMode !== 'people') paint(A.railMode); });
  document.addEventListener('power:changed', () => { if (A.railMode === 'powers') paint('powers'); });

  // tapping a tool circle runs its action
  document.addEventListener('tile:select', (e) => {
    const L = listFor(A.railMode); if (!L) return;
    const t = L[e.detail.index % L.length]; if (t) setTimeout(t.run, 60);
  });

  // the logo toggles the mode (a drag on the rail must not count as a tap)
  logo.setAttribute('role', 'button'); logo.setAttribute('tabindex', '0'); logo.setAttribute('aria-label', 'Switch the rails between people, tools and powers'); logo.setAttribute('aria-pressed', 'false');
  let down = null;
  document.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; }, true);
  const toggle = () => {
    if (A.railsAsleep && A.railsAsleep()) { A.wakeRails(); return; }
    if (A.railsPoke) A.railsPoke();
    const next = MODES[(MODES.indexOf(A.railMode) + 1) % MODES.length];
    setMode(next, true);
    toast(next === 'tools' ? 'Tools mode: tap a circle to use it, press and hold to see what it does. Tap the logo for Powers.' : next === 'powers' ? '⚡ Powers mode: shortcuts to Goldlike, your power, DMG, contracts and more. Tap the logo to go back to people.' : 'Back to people');
    if (next === 'tools' && A.award) A.award(1, 'Tried tools mode', 'railtools');
    if (next === 'powers' && A.award) A.award(1, 'Tried powers mode', 'railpowers');
  };
  document.addEventListener('click', (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 10) return;
    const hit = document.elementFromPoint(e.clientX, e.clientY);
    if (!hit || !hit.closest('.helectric')) return;
    e.stopPropagation(); e.preventDefault(); toggle();
  }, true);
  logo.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });

  A.railMode = 'people';
  { const m = store.get('railMode', 'people'); if (m === 'tools' || m === 'powers') setMode(m, false); }
})();
