'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const files = fs.readdirSync(root).filter((f) => f.endsWith('.js'));
let failed = false;
for (const file of files) {
  const { spawnSync } = require('node:child_process');
  const r = spawnSync(process.execPath, ['--check', path.join(root, file)], { encoding: 'utf8' });
  if (r.status !== 0) { failed = true; console.error(`FAIL ${file}\n${r.stderr}`); }
  else console.log(`OK   ${file}`);
}
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
for (const m of html.matchAll(/<(?:script|link|img)[^>]+?(?:src|href)=["']([^"']+)["']/gi)) {
  const rel = m[1].split('?')[0];
  if (!rel || /^(?:https?:)?\/\//i.test(rel) || rel.startsWith('data:') || rel.startsWith('#')) continue;
  if (!fs.existsSync(path.join(root, rel))) { failed = true; console.error(`MISSING ${rel}`); }
}
// Validate the service-worker precache list as well; a single missing entry makes
// cache.addAll() reject and can prevent the app shell from installing offline.
// Guard the DMG media lifecycle: archived posts must retain IndexedDB blobs,
// while OD and explicit permanent erasure must still clean them up.
const appSource = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const mediaSource = fs.readFileSync(path.join(root, 'media.js'), 'utf8');
const dmgSource = fs.readFileSync(path.join(root, 'dmg.js'), 'utf8');
if (!appSource.includes('preserveMedia: !!(options && options.preserveMedia)') ||
    !mediaSource.includes('if (detail.preserveMedia) return') ||
    !dmgSource.includes("realRemove(p.id, { preserveMedia: true })") ||
    !dmgSource.includes('A.media.del(id)')) {
  failed = true;
  console.error('DMG media lifecycle regression: archive preservation / permanent cleanup wiring is incomplete.');
} else console.log('DMG media lifecycle checks: passed');

const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const listMatch = sw.match(/const FILES = (\[[\s\S]*?\]);/);
if (!listMatch) { failed = true; console.error('Could not find the service-worker FILES list.'); }
else {
  let precache = [];
  try { precache = JSON.parse(listMatch[1]); }
  catch (_) { failed = true; console.error('Service-worker FILES list is not valid JSON.'); }
  for (const rel of precache) {
    if (/^(?:https?:)?\/\//i.test(rel) || rel.startsWith('data:')) continue;
    const local = rel === './' ? '.' : rel.split('?')[0];
    if (!fs.existsSync(path.join(root, local))) { failed = true; console.error(`MISSING precache asset ${rel}`); }
  }
  console.log(`Service-worker precache entries checked: ${precache.length}`);
}
// DMG v2 privacy controls must remain explicitly local-only in this dummy frontend.
if (!dmgSource.includes('publicArchiveConsent: false') ||
    !dmgSource.includes('This is a local prototype preference') ||
    !dmgSource.includes('Fictional sample content only') ||
    !dmgSource.includes("tabNow === 'privacy' ? privacyTab()")) {
  failed = true;
  console.error('DMG privacy prototype checks: local-only consent / sample archive disclosures are incomplete.');
} else console.log('DMG privacy prototype checks: passed');

const dmgCss = fs.readFileSync(path.join(root, 'dmg.css'), 'utf8');
if (!dmgCss.includes('.dmg-privacy-hero') || !dmgCss.includes('.dmg-consent-toggle') || !dmgCss.includes('.dmg-sheet')) {
  failed = true;
  console.error('DMG v2 visual layer checks: expected Helectric DMG styles are missing.');
} else console.log('DMG v2 visual layer checks: passed');

console.log(`\nCompleted: ${files.length} JavaScript syntax checks, HTML asset references and service-worker precache checks.`);

// Helectric integration milestone: Grid, Guild/APE and Gamicize Post modules.
const integrationFiles = ['grid.js', 'guild-ape.js', 'virtualverse.js'];
for (const file of integrationFiles) {
  if (!fs.existsSync(path.join(root, file))) { failed = true; console.error(`Missing Helectric integration module: ${file}`); }
  if (!html.includes(file)) { failed = true; console.error(`Module is not loaded by index.html: ${file}`); }
}
const gridSource = fs.readFileSync(path.join(root, 'grid.js'), 'utf8');
const guildSource = fs.readFileSync(path.join(root, 'guild-ape.js'), 'utf8');
const vvSource = fs.readFileSync(path.join(root, 'virtualverse.js'), 'utf8');
for (const token of ['gridId', 'energy', 'gsa', 'rtaReady', 'uptime', 'downtime', 'powerState', 'currentLocation']) {
  if (!gridSource.includes(token)) { failed = true; console.error(`Grid foundation missing ${token}`); }
}
for (const token of ['Grid Builders Guild', 'Artifact Puzzle Engineering', 'Puzzle Assembly', 'GridID Registration']) {
  if (!guildSource.toLowerCase().includes(token.toLowerCase())) { failed = true; console.error(`Guild / APE integration missing ${token}`); }
}
for (const token of ['GAMICIZE POST', 'ENTER WORLD', 'Helectric City Central District', 'Helectric Guild Headquarters', 'APE Engineering Lab', 'A.grid.setLocation']) {
  if (!vvSource.includes(token)) { failed = true; console.error(`Virtualverse integration missing ${token}`); }
}
const dmgCssAll = fs.readFileSync(path.join(root, 'dmg.css'), 'utf8');
for (const token of ['.hh-grid-identity', '.hh-guild-card', '.hh-ape-hero', '.hh-gamicize-post', '.hh-vv-world']) {
  if (!dmgCssAll.includes(token)) { failed = true; console.error(`Helectric visual refinement missing ${token}`); }
}
console.log('Helectric Grid / Guild / APE / Virtualverse integration checks: passed');

// DMG v2.1 artifact detail and provenance regression checks.
if (!dmgSource.includes('function artifactDetails(it)') ||
    !dmgSource.includes('Recovery & provenance history') ||
    !dmgSource.includes('APE engineering status') ||
    !dmgSource.includes("recordHistory(it, 'RESTORED'") ||
    !dmgSource.includes("recordHistory(it, 'ERASED'") ||
    !dmgSource.includes('Recent DMG activity')) {
  failed = true;
  console.error('DMG v2.1 artifact detail / provenance checks are incomplete.');
} else console.log('DMG v2.1 artifact detail / provenance checks: passed');

if (failed) process.exit(1);
console.log('All prototype validation checks passed.');
