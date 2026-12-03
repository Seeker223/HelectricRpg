/* Guild and APE prototype — local demo state connected to DMG artifact records. */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A || !A.grid) return;
  const { h, store, toast } = A;
  const db = Object.assign({ joinedGuild: null, guilds: [
    { id: 'guild-builders', name: 'Grid Builders Guild', focus: 'Engineering · APE · Mediums', members: 128, level: 4, description: 'Engineers and makers developing artifacts, tools and Grid infrastructure.' },
    { id: 'guild-sentinels', name: 'Grid Sentinels', focus: 'Protection · Recovery · Operations', members: 86, level: 3, description: 'A coordinated guild focused on defensive operations and responsible recovery.' },
    { id: 'guild-explorers', name: 'Virtualverse Explorers', focus: 'Discovery · Locations · Events', members: 214, level: 5, description: 'Citizens exploring districts, landmarks and emerging Virtualverse spaces.' }
  ], projects: [] }, store.get('guildApe', null) || {});
  const save = () => store.set('guildApe', db);
  const stage = ['Recovered', 'Puzzle Assembly', 'Stability Check', 'Design Integration', 'GridID Registration'];
  function openGuilds() {
    A.openSheet({ label: 'Guilds and APE Lab', className: 'hh-guild-sheet', build(panel) {
      let tab = 'guilds';
      const body = h('div', { class: 'sheet-body hh-guild-body' });
      const tabs = h('div', { class: 'hh-subtabs' });
      const paintTabs = () => tabs.replaceChildren(...[['guilds','Guilds'],['ape','APE Lab']].map(([id, label]) => h('button', { type:'button', class: 'hh-subtab' + (tab === id ? ' active' : ''), onclick: () => { tab = id; paint(); } }, label)));
      function guildView() {
        const current = db.guilds.find((g) => g.id === db.joinedGuild);
        const wrap = h('div', { class: 'hh-guild-list' });
        if (current) wrap.append(h('section', { class: 'hh-guild-current' }, h('span', { class: 'hh-eyebrow', text: 'YOUR GUILD' }), h('h3', { text: current.name }), h('p', { text: current.focus }), h('div', { class: 'hh-guild-stats' }, h('b', { text: current.members + ' members' }), h('b', { text: 'Guild level ' + current.level })), h('button', { type: 'button', class: 'btn btn-small', onclick: () => { db.joinedGuild = null; save(); paint(); toast('You left the demo Guild.'); } }, 'Leave Guild')));
        else wrap.append(h('p', { class: 'hh-prototype-note', text: 'You are not currently affiliated with a Guild. Join one to participate in the prototype operations.' }));
        wrap.append(h('h3', { text: 'Discover Guilds' }));
        db.guilds.forEach((g) => wrap.append(h('article', { class: 'hh-guild-card' }, h('div', { class: 'hh-guild-emblem', text: '⬡' }), h('div', { class: 'hh-guild-copy' }, h('b', { text: g.name }), h('span', { text: g.focus }), h('small', { text: g.members + ' demo members · Level ' + g.level }), h('p', { text: g.description })), h('button', { type: 'button', class: 'btn btn-small btn-primary', disabled: !!db.joinedGuild, onclick: () => { db.joinedGuild = g.id; save(); A.grid.energy(2, 'Guild affiliation'); paint(); toast('Guild joined in this prototype.'); } }, db.joinedGuild === g.id ? 'Joined' : 'Join'))));
        if (current) wrap.append(h('section', { class: 'hh-operation-card' }, h('h3', { text: 'Guild operation' }), h('p', { text: 'Coordinate a demonstration Grid operation with your Guild. This does not contact other users.' }), h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { A.grid.sync(15, current.name + ' coordinated operation'); A.grid.energy(5, 'Guild participation'); toast('Guild operation recorded locally.'); } }, 'Run demo operation +15 GSA')));
        return wrap;
      }
      function apeView() {
        const artifacts = A.dmgInfo && A.dmgInfo.db ? A.dmgInfo.db.items : [];
        const wrap = h('div', { class: 'hh-ape-view' }, h('section', { class: 'hh-ape-hero' }, h('img', { src: 'assets/helectric/ape-lab.jpg', alt: 'Helectric APE engineering concept' }), h('div', {}, h('span', { class: 'hh-eyebrow', text: 'ARTIFACT PUZZLE ENGINEERING' }), h('h3', { text: 'Turn recovered artifacts into engineered creations.' }), h('p', { text: 'The prototype models a staged engineering journey. It does not yet calculate real micro/nano Grid stability or certify ownership.' }))), h('div', { class: 'hh-ape-count' }, h('b', { text: String(artifacts.length) }), h('span', { text: 'DMG artifacts available for prototype projects' })));
        if (!artifacts.length) wrap.append(h('div', { class: 'hh-empty', text: 'No DMG artifacts yet. Archive a post in DMG to create an artifact record, then return here to start an APE project.' }));
        artifacts.forEach((artifact) => {
          const project = db.projects.find((p) => p.artifactId === artifact.artifactId);
          const currentStage = project ? project.stage : 0;
          wrap.append(h('article', { class: 'hh-ape-artifact' }, h('div', { class: 'hh-ape-artifact-icon', text: '◇' }), h('div', { class: 'hh-ape-artifact-copy' }, h('b', { text: artifact.title || artifact.text || 'Untitled artifact' }), h('small', { text: (artifact.artifactId || 'Legacy artifact') + ' · ' + (artifact.tier || 'common') })), h('span', { class: 'hh-ape-stage', text: project ? stage[currentStage] : 'Not started' }), h('button', { type: 'button', class: 'btn btn-small btn-primary', onclick: () => advance(artifact) }, project ? (currentStage >= stage.length - 1 ? 'View record' : 'Advance') : 'Start APE')));
        });
        if (db.projects.length) wrap.append(h('section', { class: 'hh-ape-projects' }, h('h3', { text: 'Engineering records' }), ...db.projects.map((p) => h('p', {}, h('b', { text: p.artifactId }), ' · ' + stage[p.stage] + ' · ' + p.updatedAt))));
        return wrap;
      }
      function advance(artifact) {
        let p = db.projects.find((x) => x.artifactId === artifact.artifactId);
        if (!p) { p = { artifactId: artifact.artifactId || artifact.id, stage: 0, createdAt: new Date().toISOString() }; db.projects.unshift(p); }
        else if (p.stage < stage.length - 1) p.stage += 1;
        p.updatedAt = new Date().toLocaleString();
        A.grid.energy(3, 'APE engineering activity'); A.grid.sync(5, 'APE project: ' + stage[p.stage]);
        save(); paint(); toast('APE stage: ' + stage[p.stage]);
      }
      function paint() { paintTabs(); body.replaceChildren(tabs, tab === 'guilds' ? guildView() : apeView()); }
      paint(); panel.append(h('div', { class: 'sheet-head' }, h('h2', { class: 'sheet-title', text: '⬡ Guilds & APE' }), h('p', { class: 'hh-sheet-sub', text: 'Organised citizens · Artifact engineering' })), body);
    }});
  }
  A.openGuilds = openGuilds;
  const tools = document.querySelector('.tool-row');
  if (tools && !tools.querySelector('.hh-guild-chip')) tools.append(h('button', { type: 'button', class: 'tool-chip hh-guild-chip', onclick: openGuilds }, '⬡ Guilds / APE'));
})();
