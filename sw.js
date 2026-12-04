/* Offline cache: the app shell and all images are cached on first load. */
const CACHE = 'need-ai-v49';
const FILES = ["./", "favicon.ico", "assets/pwa/favicon-32.png", "assets/pwa/apple-touch-icon.png", "index.html", "index.css", "dmg.css", "grid.js", "guild-ape.js", "virtualverse.js", "mature.css", "ig.js", "create.js", "hubtab.js", "sfx.js", "necro.js", "welcome.js", "welcome.css", "railsx.js", "powerfeed.js", "powershare.js", "reshare.js", "feedchat.js", "dmg.js", "powers.js", "pages.js", "onboard.js", "day7.js", "offrolling.js", "posts.js", "app.js", "social.js", "messages.js", "account.js", "activity.js", "originals.js", "collections.js", "rooms.js", "today.js", "media.js", "calls.js", "ai.js", "rails.js", "online.js", "systems.js", "community.js", "profilepage.js", "hub.js", "recs.js", "loading.js", "manifest.webmanifest", "assets/helectric/virtualverse-city.jpg", "assets/helectric/virtualverse-map.jpg", "assets/helectric/ape-lab.jpg", "assets/helectric/grid-core.jpg", "assets/helectric_hh_logo_only.png", "assets/1794918507231.jpg", "assets/Screenshot_20261112_101214_Quibbles.jpg", "assets/need-removebg-preview.png", "assets/IMG_20261031_193954_928.jpg", "assets/IMG_20261031_193955_660.jpg", "assets/file_00000000cb2c824681e51dc26220cf9c.png", "assets/comment.jpg", "assets/need_logo.jpg", "assets/IMG_20261031_194004_079.jpg", "assets/1794919322945.jpg", "assets/IMG_20261031_193955_252.jpg", "assets/Screenshot_20261112_101900_Quibbles.jpg", "assets/IMG_20261031_193955_640.jpg", "assets/NeedForSoftwares_logo.png", "assets/no_background_need_logo.jpg", "assets/NEED_symbol.png", "assets/pwa/icon-maskable-512.png", "assets/pwa/icon-192.png", "assets/pwa/icon-512.png", "assets/icons/Screenshot_20261117_052642_Google.jpg", "assets/icons/send.png", "assets/icons/1794889108399.jpg", "assets/icons/user-avatar-icon.png", "assets/icons/active.png", "assets/icons/search-interface-symbol.png", "assets/icons/active (1).png", "assets/icons/1794889203453.jpg", "assets/icons/1794889834438.jpg", "assets/icons/chat.png", "assets/icons/1794889773958.jpg", "assets/icons/home (1).png", "assets/icons/1794889811448.jpg", "assets/icons/notifications.png", "assets/icons/images.png", "assets/icons/1794889682334.jpg", "assets/icons/home.png", "assets/icons/1794889250237.jpg"];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first so new versions always show up; the cache is only the offline fallback.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
