'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'www');

function copyFile(rel) {
  const src = path.join(root, rel);
  if (!fs.existsSync(src) || !fs.statSync(src).isFile()) {
    throw new Error(`Referenced app file is missing: ${rel}`);
  }
  const dest = path.join(out, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
copyFile('index.html');
copyFile('manifest.webmanifest');
copyFile('sw.js');

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const refs = new Set();
for (const match of html.matchAll(/<(?:script|link|img)[^>]+?(?:src|href)=["']([^"']+)["']/gi)) {
  const raw = match[1].split('?')[0];
  if (!raw || /^(?:https?:)?\/\//i.test(raw) || raw.startsWith('data:') || raw.startsWith('#')) continue;
  refs.add(raw.replace(/^\.\//, ''));
}
for (const rel of refs) copyFile(rel);

// Include the complete asset library because feature modules can reference assets dynamically.
const assets = path.join(root, 'assets');
if (fs.existsSync(assets)) fs.cpSync(assets, path.join(out, 'assets'), { recursive: true });

console.log(`Prepared ${out}: ${refs.size} HTML-referenced files + assets.`);
