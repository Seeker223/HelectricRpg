/* Helectric Grid foundation — local prototype model, not a live network service. */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A) return;
  const { h, store, toast } = A;
  const makeId = () => 'HH-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Date.now().toString(36).toUpperCase();
  const state = Object.assign({
    gridId: makeId(), energy: 120, gsa: 0, rtaReady: false, uptime: 100, downtime: 0,
    power: 'Mortal', powerState: 'INACTIVE', syncState: 'IDLE', currentLocation: null, operations: [], lastSync: null
  }, store.get('grid', null) || {});
  if (!state.gridId) state.gridId = makeId();
  state.power = A.dmgPower && A.dmgPower.get() || state.power || 'Mortal';
  const save = () => store.set('grid', state);
  if (typeof state.powerState !== 'string' || ['IDLE','RTA READY','SYNCHRONIZING','POWER ACTIVE'].includes(state.powerState)) state.powerState = state.power === 'Mortal' ? 'INACTIVE' : 'ACTIVE';
  if (!state.syncState) state.syncState = 'IDLE';
  save();
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, Number(n) || 0));
  function sync(delta, reason) {
    state.gsa = clamp(state.gsa + delta, 0, 100);
    state.rtaReady = state.gsa >= 100;
    state.syncState = state.rtaReady ? 'RTA READY' : state.gsa > 0 ? 'SYNCHRONIZING' : 'IDLE';
    state.lastSync = new Date().toISOString();
    state.operations.unshift({ id: 'OP-' + Date.now().toString(36), reason: reason || 'Grid synchronization', gsa: state.gsa, at: state.lastSync });
    state.operations = state.operations.slice(0, 20);
    save();
    document.dispatchEvent(new CustomEvent('grid:changed', { detail: { state } }));
  }
  function energy(delta, reason) {
    state.energy = Math.max(0, state.energy + delta);
    if (delta > 0) sync(2, reason || 'Social activity');
    else save();
    document.dispatchEvent(new CustomEvent('grid:energy', { detail: { delta, reason } }));
  }
  function setLocation(location) {
    state.currentLocation = location ? { id: location.id, name: location.name, district: location.district || '', enteredAt: new Date().toISOString() } : null;
    save();
    document.dispatchEvent(new CustomEvent('grid:location', { detail: { location: state.currentLocation } }));
  }
  A.grid = { state, save, sync, energy, setLocation, getPowerState: () => state.powerState };
  document.addEventListener('power:changed', (e) => {
    state.power = e.detail && e.detail.power || 'Mortal';
    state.powerState = state.power === 'Mortal' ? 'INACTIVE' : 'ACTIVE';
    save();
  });
  document.addEventListener('like:change', (e) => { if (e.detail && e.detail.on) energy(1, 'Social interaction'); });
  document.addEventListener('post:added', (e) => { const p = A.posts[e.detail && e.detail.id]; if (p && p.mine) energy(2, 'Created a social post'); });
  document.addEventListener('dmg:changed', () => { state.power = A.dmgPower && A.dmgPower.get() || state.power; save(); });

  function openGrid() {
    A.openSheet({ label: 'Helectric Grid', className: 'hh-grid-sheet', build(panel, api) {
      const body = h('div', { class: 'sheet-body hh-grid-body' });
      const paint = () => {
        const loc = state.currentLocation;
        body.replaceChildren(
          h('section', { class: 'hh-grid-identity' }, h('span', { class: 'hh-eyebrow', text: 'CITIZEN GRID ID' }), h('strong', { text: state.gridId }), h('small', { text: 'Local prototype identity · not a verified account credential' })),
          h('div', { class: 'hh-grid-metrics' },
            metric('⚡', 'Energy', state.energy, 'Social resource'),
            metric('◈', 'GSA', state.gsa + '%', 'Grid Synchronization / Action'),
            metric('◎', 'RTA', state.rtaReady ? 'READY' : 'PENDING', 'Real-Time Action')),
          h('section', { class: 'hh-grid-progress' }, h('div', { class: 'hh-row' }, h('b', { text: 'Synchronization' }), h('strong', { text: state.gsa + '%' })), h('div', { class: 'hh-progress' }, h('i', { style: 'width:' + state.gsa + '%' })), h('p', { text: state.rtaReady ? 'This prototype operation has reached 100% GSA and is marked RTA-ready.' : 'Advance synchronization to model an operation moving toward real-time execution.' })),
          h('div', { class: 'hh-grid-actions' },
            h('button', { class: 'btn btn-primary', type: 'button', onclick: () => { sync(10, 'Manual Grid synchronization'); paint(); } }, 'Synchronize +10%'),
            h('button', { class: 'btn btn-small', type: 'button', onclick: () => { state.gsa = 0; state.rtaReady = false; state.syncState = 'IDLE'; save(); paint(); } }, 'Reset demo operation')),
          h('section', { class: 'hh-grid-state' }, h('h3', { text: 'Live Grid state' }),
            row('Active Power', state.power), row('Power status', state.powerState), row('Synchronization state', state.syncState), row('Uptime', state.uptime + '%'), row('Downtime', state.downtime + '%'), row('Current VV location', loc ? loc.name : 'Outside Virtualverse')),
          h('section', { class: 'hh-grid-history' }, h('h3', { text: 'Recent synchronization events' }), ...(state.operations.length ? state.operations.slice(0, 6).map((op) => h('p', {}, h('b', { text: op.gsa + '% GSA' }), ' · ' + op.reason)) : [h('p', { text: 'No synchronization events yet.' })])),
          h('p', { class: 'hh-prototype-note', text: 'Prototype model: Energy, GSA, RTA, Uptime and Downtime are stored locally on this device. No shared Grid, server authority or real-time multiplayer synchronization exists yet.' })
        );
      };
      function metric(icon, label, value, note) { return h('div', { class: 'hh-grid-metric' }, h('span', { text: icon }), h('small', { text: label }), h('b', { text: String(value) }), h('em', { text: note })); }
      function row(label, value) { return h('div', { class: 'hh-grid-state-row' }, h('span', { text: label }), h('b', { text: String(value) })); }
      paint(); panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: '◈ The Grid' }), h('p', { class: 'hh-sheet-sub', text: 'Identity · Energy · Synchronization · Action' })), body);
    }});
  }
  A.openGrid = openGrid;
  const tools = document.querySelector('.tool-row');
  if (tools && !tools.querySelector('.hh-grid-chip')) tools.append(h('button', { type: 'button', class: 'tool-chip hh-grid-chip', onclick: openGrid }, '◈ Grid'));
})();
