/*
 * Accounts and settings:
 *  - sign up / log in / forgot password / guest mode (stored on this device only)
 *  - edit profile (name, username, bio, location, photo)
 *  - settings: dark mode, live activity, blocked accounts, hidden posts, log out, delete data
 * NOTE: this is a front-end demo. Accounts live in this browser's localStorage, so it is NOT real security.
 */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A) return;
  const { h, store, toast, people } = A;

  /* ---------- theme ---------- */
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const currentTheme = () => (root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    store.set('theme', t);
    if (meta) meta.setAttribute('content', t === 'dark' ? '#000000' : '#ffffff');
    document.dispatchEvent(new CustomEvent('theme:changed', { detail: { theme: t } }));
  }
  if (meta) meta.setAttribute('content', currentTheme() === 'dark' ? '#000000' : '#ffffff');
  A.setTheme = setTheme;

  /* ---------- appearance variants ---------- */
  const LIGHT = [['classic', 'Classic white', '#ffffff', '#f1f1f1'], ['warm', 'Warm paper', '#f6efe4', '#fffaf1'], ['mist', 'Cool mist', '#e9eff6', '#ffffff'], ['blush', 'Blush', '#fbeef2', '#ffffff']];
  const DARK = [['standard', 'Standard', '#121212', '#333333'], ['amoled', 'AMOLED black', '#000000', '#161616'], ['midnight', 'Midnight blue', '#0b1220', '#1b2740'], ['espresso', 'Espresso', '#17120e', '#2b2219']];
  const variants = { light: store.get('lightVariant', 'classic'), dark: store.get('darkVariant', 'standard') };
  function applyVariants() { root.setAttribute('data-light', variants.light); root.setAttribute('data-dark', variants.dark); }
  applyVariants();
  A.variants = { LIGHT, DARK, get: () => Object.assign({}, variants), set(kind, id) { variants[kind] = id; store.set(kind + 'Variant', id); applyVariants(); } };

  /* ---------- settings store ---------- */
  const settings = Object.assign({ activity: true }, store.get('settings', {}));
  A.settings = settings;
  const saveSettings = () => store.set('settings', settings);

  /* ---------- password hashing (PBKDF2 when available) ---------- */
  const enc = new TextEncoder();
  const toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  async function hashPassword(pw, salt) {
    if (window.crypto && crypto.subtle) {
      const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256);
      return 'pbkdf2:' + toHex(bits);
    }
    let x = 5381; const str = salt + pw; // very weak fallback for insecure contexts (file://)
    for (let i = 0; i < str.length; i++) x = ((x << 5) + x + str.charCodeAt(i)) | 0;
    return 'weak:' + (x >>> 0).toString(16);
  }
  const newSalt = () => Array.from(crypto.getRandomValues ? crypto.getRandomValues(new Uint8Array(12)) : [1, 2, 3, 4], (b) => b.toString(16)).join('');

  /* ---------- helpers ---------- */
  const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const userOk = (v) => /^[a-z0-9_]{3,20}$/.test(v);
  function strength(pw) {
    let s = 0;
    if (pw.length >= 8) s++;
    if (pw.length >= 12) s++;
    if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
    if (/\d/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return Math.min(4, s);
  }
  const handleTaken = (handle, exceptMe) => Object.values(people).some((p) => p.handle === handle && !(exceptMe && p.id === 'me'));

  function field(label, input, hint) {
    const err = h('p', { class: 'field-error', role: 'alert', hidden: true });
    const wrap = h('label', { class: 'field' }, h('span', { class: 'field-label', text: label }), input, hint ? h('span', { class: 'field-hint', text: hint }) : null, err);
    wrap.setError = (msg) => { err.textContent = msg || ''; err.hidden = !msg; input.setAttribute('aria-invalid', msg ? 'true' : 'false'); input.classList.toggle('invalid', !!msg); };
    return wrap;
  }
  function pwInput(id, auto) {
    const input = h('input', { type: 'password', class: 'text-input', id, autocomplete: auto, 'aria-label': id });
    const toggle = h('button', { type: 'button', class: 'pw-toggle', 'aria-label': 'Show password' }, 'Show');
    toggle.addEventListener('click', () => { const show = input.type === 'password'; input.type = show ? 'text' : 'password'; toggle.textContent = show ? 'Hide' : 'Show'; toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); });
    return { input, row: h('div', { class: 'pw-row' }, input, toggle) };
  }

  /* ---------- session ---------- */
  function applyAccountToProfile(acc) {
    if (!acc) return;
    people.me.name = acc.name; people.me.handle = acc.username;
    A.applyMeChange();
  }
  function startSession(mode, acc) {
    store.set('session', { mode, date: new Date().toISOString() });
    if (acc) applyAccountToProfile(acc);
    document.dispatchEvent(new CustomEvent('session:start', { detail: { mode } }));
  }

  /* ---------- auth screen ---------- */
  let authEl = null;
  function showAuth() {
    if (authEl) return;
    const account = store.get('account', null);
    let mode = account ? 'login' : 'signup';
    let fails = 0; let lockedUntil = 0;

    const tabLogin = h('button', { type: 'button', class: 'auth-tab', role: 'tab' }, 'Log in');
    const tabSignup = h('button', { type: 'button', class: 'auth-tab', role: 'tab' }, 'Sign up');
    const formWrap = h('div', { class: 'auth-form-wrap' });
    const guest = h('button', { type: 'button', class: 'link-btn auth-guest' }, 'Continue as guest');
    authEl = h('div', { class: 'auth-screen', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Welcome to Need AI' },
      h('div', { class: 'auth-card' },
        h('img', { class: 'auth-logo', src: 'assets/NEED_symbol.png', alt: '' }),
        h('h1', { class: 'auth-title', text: 'Need AI' }),
        h('p', { class: 'auth-sub', text: 'The first delete-content, DMG, vawulence social network.' }),
        h('div', { class: 'auth-tabs', role: 'tablist' }, tabLogin, tabSignup),
        formWrap, guest,
        h('p', { class: 'auth-foot', text: 'Demo app: your account is stored only on this device.' })));
    authEl.style.zIndex = '9500';
    document.body.append(authEl);

    function finish() { authEl.classList.remove('open'); const el = authEl; authEl = null; setTimeout(() => el.remove(), 250); }

    /* sign-up form */
    function signupForm() {
      const name = h('input', { type: 'text', class: 'text-input', autocomplete: 'name', maxlength: '40' });
      const user = h('input', { type: 'text', class: 'text-input', autocomplete: 'username', maxlength: '20', autocapitalize: 'off', spellcheck: 'false' });
      const email = h('input', { type: 'email', class: 'text-input', autocomplete: 'email', inputmode: 'email' });
      const pw = pwInput('new-password', 'new-password');
      const pw2 = pwInput('confirm-password', 'new-password');
      const meter = h('div', { class: 'meter' }, h('i'), h('i'), h('i'), h('i'));
      const meterText = h('span', { class: 'field-hint' });
      const terms = h('input', { type: 'checkbox', id: 'terms' });
      const termsErr = h('p', { class: 'field-error', hidden: true, role: 'alert' });
      const submit = h('button', { type: 'submit', class: 'btn btn-primary auth-submit' }, 'Create account');
      const fName = field('Full name', name); const fUser = field('Username', user, 'Letters, numbers and underscores, 3 to 20 characters.');
      const fEmail = field('Email', email); const fPw = field('Password', pw.row); const fPw2 = field('Confirm password', pw2.row);
      pw.input.addEventListener('input', () => {
        const s = strength(pw.input.value);
        meter.querySelectorAll('i').forEach((i, n) => { i.className = n < s ? 's' + s : ''; });
        meterText.textContent = pw.input.value ? ['Too weak', 'Weak', 'Okay', 'Good', 'Strong'][s] : '';
      });
      const form = h('form', { class: 'auth-form', novalidate: true },
        fName, fUser, fEmail, fPw, h('div', { class: 'meter-row' }, meter, meterText), fPw2,
        h('label', { class: 'terms' }, terms, h('span', { text: 'I agree to the Terms and Privacy Policy' })), termsErr, submit);
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        let ok = true;
        const nm = name.value.trim(); const un = user.value.trim().toLowerCase(); const em = email.value.trim().toLowerCase();
        fName.setError(nm.length < 2 ? 'Enter your full name.' : ''); if (nm.length < 2) ok = false;
        const uErr = !userOk(un) ? 'Use 3 to 20 letters, numbers or underscores.' : handleTaken(un, true) ? 'That username is taken.' : '';
        fUser.setError(uErr); if (uErr) ok = false;
        fEmail.setError(emailOk(em) ? '' : 'Enter a valid email address.'); if (!emailOk(em)) ok = false;
        const pErr = pw.input.value.length < 8 ? 'Use at least 8 characters.' : strength(pw.input.value) < 2 ? 'Add numbers, capitals or symbols.' : '';
        fPw.setError(pErr); if (pErr) ok = false;
        const p2Err = pw2.input.value !== pw.input.value ? 'Passwords do not match.' : '';
        fPw2.setError(p2Err); if (p2Err) ok = false;
        termsErr.hidden = terms.checked; termsErr.textContent = terms.checked ? '' : 'Please accept to continue.'; if (!terms.checked) ok = false;
        if (!ok) { const bad = form.querySelector('.invalid'); if (bad) bad.focus(); return; }
        const existing = store.get('account', null);
        if (existing && existing.email !== em) { fEmail.setError('An account already exists on this device. Log in instead.'); return; }
        submit.disabled = true; submit.textContent = 'Creating…';
        const salt = newSalt();
        const acc = { name: nm, username: un, email: em, salt, hash: await hashPassword(pw.input.value, salt), created: new Date().toISOString() };
        store.set('account', acc);
        startSession('account', acc);
        finish(); toast('Welcome, ' + nm.split(' ')[0] + '!');
      });
      return form;
    }

    /* log-in form */
    function loginForm() {
      const id = h('input', { type: 'text', class: 'text-input', autocomplete: 'username', autocapitalize: 'off', spellcheck: 'false' });
      const pw = pwInput('current-password', 'current-password');
      const fId = field('Email or username', id); const fPw = field('Password', pw.row);
      const forgot = h('button', { type: 'button', class: 'link-btn' }, 'Forgot password?');
      const submit = h('button', { type: 'submit', class: 'btn btn-primary auth-submit' }, 'Log in');
      const info = h('p', { class: 'field-error', role: 'alert', hidden: true });
      const form = h('form', { class: 'auth-form', novalidate: true }, fId, fPw, info, h('div', { class: 'auth-links' }, forgot), submit);
      if (!account) info.textContent = '', info.hidden = true;
      forgot.addEventListener('click', () => resetPassword());
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        info.hidden = true; fId.setError(''); fPw.setError('');
        if (Date.now() < lockedUntil) { info.textContent = 'Too many attempts. Try again in ' + Math.ceil((lockedUntil - Date.now()) / 1000) + 's.'; info.hidden = false; return; }
        const val = id.value.trim().toLowerCase();
        if (!val) { fId.setError('Enter your email or username.'); id.focus(); return; }
        if (!pw.input.value) { fPw.setError('Enter your password.'); pw.input.focus(); return; }
        const acc = store.get('account', null);
        if (!acc) { info.textContent = 'No account on this device yet. Sign up first.'; info.hidden = false; return; }
        submit.disabled = true; submit.textContent = 'Logging in…';
        const hash = await hashPassword(pw.input.value, acc.salt);
        submit.disabled = false; submit.textContent = 'Log in';
        if ((val === acc.email || val === acc.username) && hash === acc.hash) {
          startSession('account', acc); finish(); toast('Welcome back, ' + acc.name.split(' ')[0] + '!');
        } else {
          fails++;
          if (fails >= 5) { lockedUntil = Date.now() + 30000; fails = 0; info.textContent = 'Too many attempts. Try again in 30s.'; }
          else info.textContent = 'Incorrect email/username or password.';
          info.hidden = false;
        }
      });
      return form;
    }

    function resetPassword() {
      const acc = store.get('account', null);
      const email = h('input', { type: 'email', class: 'text-input', autocomplete: 'email' });
      const pw = pwInput('reset-password', 'new-password');
      const fEmail = field('Account email', email); const fPw = field('New password', pw.row);
      const submit = h('button', { type: 'submit', class: 'btn btn-primary auth-submit' }, 'Reset password');
      const back = h('button', { type: 'button', class: 'link-btn' }, 'Back to log in');
      const form = h('form', { class: 'auth-form', novalidate: true },
        h('p', { class: 'auth-sub', text: 'A real app would email you a link. In this demo you can set a new password right here.' }),
        fEmail, fPw, submit, h('div', { class: 'auth-links' }, back));
      back.addEventListener('click', () => render('login'));
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        fEmail.setError(''); fPw.setError('');
        if (!acc || email.value.trim().toLowerCase() !== acc.email) { fEmail.setError('No account with that email on this device.'); return; }
        if (pw.input.value.length < 8 || strength(pw.input.value) < 2) { fPw.setError('Use at least 8 characters with numbers, capitals or symbols.'); return; }
        acc.salt = newSalt(); acc.hash = await hashPassword(pw.input.value, acc.salt);
        store.set('account', acc); toast('Password updated. Log in with your new password.'); render('login');
      });
      formWrap.replaceChildren(form); email.focus();
    }

    function render(m) {
      mode = m;
      tabLogin.classList.toggle('active', m === 'login'); tabSignup.classList.toggle('active', m === 'signup');
      tabLogin.setAttribute('aria-selected', String(m === 'login')); tabSignup.setAttribute('aria-selected', String(m === 'signup'));
      formWrap.replaceChildren(m === 'login' ? loginForm() : signupForm());
    }
    tabLogin.addEventListener('click', () => render('login'));
    tabSignup.addEventListener('click', () => render('signup'));
    guest.addEventListener('click', () => { startSession('guest', null); finish(); toast('Browsing as a guest'); });
    render(mode);
    requestAnimationFrame(() => { authEl.classList.add('open'); const f = authEl.querySelector('input'); if (f) f.focus({ preventScroll: true }); });
  }
  A.showAuth = showAuth;

  function logout() {
    A.closeAllSheets();
    store.set('session', null);
    toast('Logged out');
    showAuth();
  }

  /* ---------- edit profile ---------- */
  function cropSquare(file, size) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file); const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = size;
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        c.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
        URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
      img.src = url;
    });
  }

  function openEditProfile() {
    const me = people.me;
    A.openSheet({
      label: 'Edit profile',
      className: 'composer-sheet',
      build(panel, api) {
        let avatarSrc = me.avatar;
        const preview = h('img', { class: 'avatar avatar-xl', alt: 'Profile photo', src: avatarSrc });
        const file = h('input', { type: 'file', accept: 'image/*', class: 'sr-only', id: 'avatar-file' });
        const pick = h('label', { class: 'btn btn-outline btn-small', for: 'avatar-file' }, 'Change photo');
        const reset = h('button', { type: 'button', class: 'link-btn' }, 'Remove');
        file.addEventListener('change', async () => {
          const f = file.files && file.files[0]; if (!f) return;
          try { avatarSrc = await cropSquare(f, 256); preview.src = avatarSrc; } catch (_) { toast('That file could not be read as an image'); }
        });
        reset.addEventListener('click', () => { avatarSrc = 'assets/NEED_symbol.png'; preview.src = avatarSrc; file.value = ''; });

        const name = h('input', { type: 'text', class: 'text-input', maxlength: '40', value: me.name });
        const user = h('input', { type: 'text', class: 'text-input', maxlength: '20', value: me.handle, autocapitalize: 'off', spellcheck: 'false' });
        const bio = h('textarea', { class: 'text-input', maxlength: '160', rows: '3' }); bio.value = me.bio || '';
        const loc = h('input', { type: 'text', class: 'text-input', maxlength: '40', value: me.location || '' });
        const bioCount = h('span', { class: 'field-hint', text: bio.value.length + '/160' });
        bio.addEventListener('input', () => { bioCount.textContent = bio.value.length + '/160'; });
        const fName = field('Name', name); const fUser = field('Username', user); const fBio = field('Bio', bio); const fLoc = field('Location', loc);
        const save = h('button', { type: 'button', class: 'btn btn-primary composer-post' }, 'Save changes');
        save.addEventListener('click', () => {
          const nm = name.value.trim(); const un = user.value.trim().toLowerCase();
          fName.setError(nm.length < 1 ? 'Name cannot be empty.' : '');
          const uErr = !userOk(un) ? 'Use 3 to 20 letters, numbers or underscores.' : handleTaken(un, true) ? 'That username is taken.' : '';
          fUser.setError(uErr);
          if (nm.length < 1 || uErr) return;
          me.name = nm; me.handle = un; me.bio = bio.value.trim(); me.location = loc.value.trim(); me.avatar = avatarSrc;
          const acc = store.get('account', null);
          if (acc) { acc.name = nm; acc.username = un; store.set('account', acc); }
          A.applyMeChange();
          toast('Profile updated');
          api.close();
        });
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Edit profile' })),
          h('div', { class: 'sheet-body edit-body' },
            h('div', { class: 'edit-avatar' }, preview, h('div', { class: 'edit-avatar-actions' }, pick, reset)), file,
            fName, fUser, fBio, bioCount, fLoc),
          h('div', { class: 'composer-foot' }, save));
      }
    });
  }
  A.openEditProfile = openEditProfile;

  /* ---------- settings ---------- */
  function switchRow(title, desc, value, onChange) {
    const sw = h('button', { type: 'button', class: 'switch', role: 'switch', 'aria-checked': String(!!value), 'aria-label': title }, h('span', { class: 'knob' }));
    const row = h('div', { class: 'setting-row' }, h('div', { class: 'setting-text' }, h('strong', { text: title }), desc ? h('span', { text: desc }) : null), sw);
    const set = (v) => { sw.setAttribute('aria-checked', String(v)); sw.classList.toggle('on', v); };
    set(!!value);
    sw.addEventListener('click', () => { const v = sw.getAttribute('aria-checked') !== 'true'; set(v); onChange(v); });
    row.sw = sw; row.set = set;
    return row;
  }

  function openBlocked() {
    A.openSheet({
      label: 'Blocked accounts',
      className: 'saved-sheet',
      build(panel) {
        const list = h('div', { class: 'saved-list' });
        const empty = h('p', { class: 'comment-empty', text: 'You have not blocked anyone.' });
        function paint() {
          const ids = Object.keys(A.blocked).filter((id) => people[id]);
          empty.hidden = ids.length > 0;
          list.replaceChildren(...ids.map((id) => h('div', { class: 'saved-row' },
            h('div', { class: 'saved-open' }, A.avatar(people[id], 'avatar-md'), h('span', { class: 'saved-main' }, h('strong', { text: people[id].name }), h('span', { class: 'saved-text', text: '@' + people[id].handle }))),
            h('button', { type: 'button', class: 'btn btn-outline btn-small unblock', onclick: () => { A.setBlocked(id, false); paint(); } }, 'Unblock'))));
        }
        paint();
        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Blocked accounts' })), h('div', { class: 'sheet-body' }, list, empty));
      }
    });
  }

  function openSettings() {
    A.openSheet({
      label: 'Settings',
      className: 'settings-sheet',
      build(panel) {
        const hiddenCount = () => Object.keys(A.hidden).length;
        const session = store.get('session', null);
        const acc = store.get('account', null);

        const dark = switchRow('Dark mode', 'Use a dark background to reduce glare.', currentTheme() === 'dark', (v) => setTheme(v ? 'dark' : 'light'));
        const sync = () => dark.set(currentTheme() === 'dark');
        document.addEventListener('theme:changed', sync);

        function variantPicker() {
          const wrap = h('div', { class: 'variants' });
          const grid = (kind, title, list) => {
            const g = h('div', { class: 'variant-grid', role: 'radiogroup', 'aria-label': title });
            const paint = () => g.replaceChildren(...list.map(([id, label, bg, card]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(variants[kind] === id), class: 'variant' + (variants[kind] === id ? ' on' : ''), onclick: () => { A.variants.set(kind, id); if (currentTheme() !== kind) setTheme(kind); paint(); } },
              h('i', { style: 'background:' + bg }, h('b', { style: 'background:' + card })), h('span', { text: label }))));
            paint(); return h('div', {}, h('p', { class: 'status-note', text: title }), g);
          };
          wrap.append(grid('light', 'White mode style', LIGHT), grid('dark', 'Dark mode style', DARK));
          return wrap;
        }

        const activity = switchRow('Live activity', 'Get likes, comments, followers and messages while you use the app (simulated).', settings.activity, (v) => { settings.activity = v; saveSettings(); });

        const restore = h('button', { type: 'button', class: 'menu-row' }, h('span', { text: 'Restore hidden posts' }), h('span', { class: 'menu-badge', text: String(hiddenCount()) }), h('span', { class: 'menu-chev', text: '›' }));
        restore.addEventListener('click', () => {
          if (!hiddenCount()) { toast('No hidden posts'); return; }
          Object.keys(A.hidden).forEach((k) => delete A.hidden[k]); store.set('hidden', A.hidden);
          document.dispatchEvent(new CustomEvent('feed:refilter')); restore.querySelector('.menu-badge').textContent = '0'; toast('Hidden posts restored');
        });
        const blockedRow = h('button', { type: 'button', class: 'menu-row', onclick: openBlocked }, h('span', { text: 'Blocked accounts' }), h('span', { class: 'menu-badge', text: String(Object.keys(A.blocked).length) }), h('span', { class: 'menu-chev', text: '›' }));
        const editRow = h('button', { type: 'button', class: 'menu-row', onclick: openEditProfile }, h('span', { text: 'Edit profile' }), h('span', { class: 'menu-chev', text: '›' }));

        const who = session && session.mode === 'account' && acc ? 'Signed in as ' + acc.email : 'Browsing as a guest';
        let confirmDel = false;
        const del = h('button', { type: 'button', class: 'menu-row danger-row' }, h('span', { text: 'Delete my data' }));
        del.addEventListener('click', () => {
          if (!confirmDel) { confirmDel = true; del.firstChild.textContent = 'Tap again to delete everything on this device'; setTimeout(() => { confirmDel = false; del.firstChild.textContent = 'Delete my data'; }, 3500); return; }
          A.resetAll();
        });
        const out = h('button', { type: 'button', class: 'menu-row', onclick: logout }, h('span', { text: session && session.mode === 'account' ? 'Log out' : 'Sign in or create an account' }));

        panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: 'Settings' })),
          h('div', { class: 'sheet-body settings-body' },
            h('h3', { class: 'settings-h', text: 'Appearance' }), dark, variantPicker(),
            h('h3', { class: 'settings-h', text: 'Notifications' }), activity,
            h('h3', { class: 'settings-h', text: 'Privacy and safety' }), blockedRow, restore,
            h('h3', { class: 'settings-h', text: 'Account' }), h('p', { class: 'status-note', text: who }), editRow, out, del,
            h('h3', { class: 'settings-h', text: 'About' }), h('p', { class: 'status-note', text: 'Need AI · version 1.0. Everything you do here is stored only on this device.' })));
      }
    });
  }
  A.openSettings = openSettings;

  /* ---------- start up ---------- */
  const session = store.get('session', null);
  if (!session) showAuth();
  else {
    const acc = store.get('account', null);
    if (session.mode === 'account' && acc) applyAccountToProfile(acc);
  }
})();
