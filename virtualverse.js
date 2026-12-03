/* Gamicize Posts — feed-native portals into represented Virtualverse locations. */
(() => {
  'use strict';
  const A = window.NeedApp;
  if (!A || !A.grid) return;
  const { h, store, toast } = A;
  const locations = [
    { id:'vv-central', name:'Helectric City Central District', district:'Central District', type:'Urban hub', image:'assets/helectric/virtualverse-city.jpg', description:'A connected city district for exploration, public events, creator activity and social encounters.', activities:['Explore the district','Visit public event spaces','Meet other Citizens'] },
    { id:'vv-guild-hq', name:'Helectric Guild Headquarters', district:'Guild Quarter', type:'Guild facility', image:'assets/helectric/virtualverse-map.jpg', description:'The coordination hub for Guild identity, operations, briefings and member activity.', activities:['View Guild operations','Visit the briefing hall','Check Guild facilities'] },
    { id:'vv-ape-lab', name:'APE Engineering Lab', district:'Innovation Quarter', type:'Engineering facility', image:'assets/helectric/ape-lab.jpg', description:'A location dedicated to Artifact Puzzle Engineering, assembly workflows and research.', activities:['Inspect artifact projects','Explore the assembly floor','Review Grid stability concepts'] }
  ];
  function enter(loc) {
    A.grid.setLocation(loc);
    A.grid.sync(5, 'Entered Virtualverse location: ' + loc.name);
    const content = h('div', { class: 'sheet-body hh-vv-world' },
      h('div', { class: 'hh-vv-scene' }, h('img', { src: loc.image, alt: loc.name }), h('span', { class: 'hh-vv-live' }, '● DEMO LOCATION')),
      h('span', { class: 'hh-eyebrow', text: loc.district + ' · ' + loc.type }), h('h3', { text: loc.name }), h('p', { text: loc.description }),
      h('div', { class: 'hh-vv-activities' }, ...loc.activities.map((x) => h('div', {}, h('span', { text:'◇' }), h('b', { text:x })))),
      h('div', { class: 'hh-vv-session' }, h('b', { text: 'Virtualverse session active' }), h('span', { text: 'Current location is now recorded in your local Grid state. Scrolling the feed does not run a 3D world simulation.' })),
      h('button', { type:'button', class:'btn btn-primary hh-vv-return', onclick: () => { A.grid.setLocation(null); toast('Returned to the social feed.'); A.closeAllSheets && A.closeAllSheets(); } }, '← Return to Feed'));
    A.openSheet({ label: 'Virtualverse location', className: 'hh-vv-sheet', build(panel) { panel.append(h('div', { class:'sheet-head' }, h('h2', { class:'sheet-title', text:'The Virtualverse' }), h('p', { class:'hh-sheet-sub', text:'Your social world has a place.' })), content); } });
    toast('Location changed: ' + loc.name);
  }
  function openLocation(loc) {
    A.openSheet({ label:'Gamicize Post location', className:'hh-vv-sheet', build(panel) {
      panel.append(h('div', { class:'sheet-head' }, h('h2', { class:'sheet-title', text:'Enter Virtualverse' }), h('p', { class:'hh-sheet-sub', text:'This post represents a location in the Helectric world.' })),
        h('div', { class:'sheet-body hh-vv-entry' }, h('img', { src:loc.image, alt:loc.name }), h('span', { class:'hh-eyebrow', text:loc.district + ' · ' + loc.type }), h('h3', { text:loc.name }), h('p', { text:loc.description }), h('p', { class:'hh-prototype-note', text:'Early prototype: this opens a location session and persists your current location. A 3D scene renderer, shared world state, movement and multiplayer are future integrations.' }), h('button', { type:'button', class:'btn btn-primary', onclick:() => { A.closeAllSheets && A.closeAllSheets(); setTimeout(() => enter(loc), 80); } }, 'Enter Location →')));
    }});
  }
  function decorate(p, loc) {
    if (!p || !p.el || p.el.querySelector('.hh-gamicize-badge')) return;
    p.el.classList.add('hh-gamicize-post');
    const image = p.el.querySelector('.Post_pic');
    if (image) image.classList.add('hh-gamicize-image');
    const badge = h('div', { class:'hh-gamicize-badge' }, h('span', { text:'🎮' }), h('b', { text:'GAMICIZE POST' }), h('small', { text:'VIRTUALVERSE LOCATION' }));
    const meta = h('div', { class:'hh-gamicize-meta' }, h('div', {}, h('b', { text:loc.name }), h('span', { text:loc.district + ' · ' + loc.type })), h('button', { type:'button', class:'hh-gamicize-enter', onclick:() => openLocation(loc) }, 'ENTER WORLD →'));
    if (image) image.after(badge, meta); else p.el.querySelector('.post_head').after(badge, meta);
  }
  {
    const posts = [
      { id:'hh-vv-central-post', loc:locations[0], title:'Helectric City is open for exploration.', text:'This is not a video of the city. This Gamicize Post represents the Central District as a location in the Helectric Virtualverse. Enter the world from this post.', likes:42 },
      { id:'hh-vv-guild-post', loc:locations[1], title:'The Guild Headquarters is now on the Grid.', text:'Guild briefings, member activity and coordinated operations have a home in the Virtualverse. Enter this represented location.', likes:28 },
      { id:'hh-vv-ape-post', loc:locations[2], title:'Step inside the APE Engineering Lab.', text:'Explore the Artifact Puzzle Engineering concept space and follow the journey from DMG recovery to engineered artifacts.', likes:35 }
    ];
    posts.forEach((item) => {
      if (A.posts[item.id]) { decorate(A.posts[item.id], item.loc); return; }
      const p = A.addPost({ id:item.id, author:'a-helectric', date:new Date(Date.now() - (item.likes * 60000)), title:item.title, text:item.text, image:item.loc.image, images:[item.loc.image], baseLikes:item.likes, comments:[] }, { position:'end' });
      p.gamicizeLocation = item.loc.id;
      decorate(p, item.loc);
    });
  }
  // Preserve the location identity across reloads and decorate the seeded posts from their IDs.
  const known = { 'hh-vv-central-post':locations[0], 'hh-vv-guild-post':locations[1], 'hh-vv-ape-post':locations[2] };
  Object.values(A.posts).forEach((p) => { if (known[p.id]) decorate(p, known[p.id]); });
  const tools = document.querySelector('.tool-row');
  if (tools && !tools.querySelector('.hh-vv-chip')) tools.append(h('button', { type:'button', class:'tool-chip hh-vv-chip', onclick:() => A.openGrid() }, '🌐 Virtualverse'));
  A.virtualverse = { locations, enter: (id) => { const loc = locations.find((x) => x.id === id); if (loc) enter(loc); } };
})();
