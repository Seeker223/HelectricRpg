# Need AI (front-end)

Static front-end social app. Serve this folder with any static web server and open `index.html`.

| File | What it does |
|---|---|
| `index.html`, `index.css` | Layout, styles, light and dark themes |
| `offrolling.js` | Circular tile rails (top and right) |
| `posts.js` | Relative timestamps |
| `app.js` | Core: posts, comments, profiles, status viewer, search, notifications, sheets |
| `social.js` | Create post, For you / Following tabs, post menu, saved posts, photo viewer, endless feed |
| `messages.js` | Inbox and chat with simulated replies |
| `account.js` | Sign up / log in / guest, edit profile, settings, dark mode |
| `activity.js` | Simulated live activity (likes, comments, followers, messages) |
| `sw.js`, `manifest.webmanifest` | Installable app and offline cache |

All data (account, posts, likes, comments, chats, settings) is stored in the browser's localStorage on this device.
There is no server: accounts are a demo and are not real security. To connect a backend later, replace the
`store` calls in `app.js` and the simulated modules (`activity.js`, reply logic in `messages.js`).

APK: see `BUILD_APK.md`.

## Originals layer (originals.js)
Spin (land on someone new), Peek (press and hold a tile), Orbit (your network as orbiting circles), Moods (12h vibe on your ring and posts), Time capsules and Polls (in the composer), Roll Score (XP, levels, streaks, Daily Roll, 14 badges).

Collections (collections.js): add posts (post menu) and people (profile) to named collections, then roll through them card by card.

Rolling rooms (rooms.js): simulated live rooms where members sit in a ring that rolls to whoever speaks. Create your own rooms.

Today (today.js): home-screen dashboard sheet; also opens from the "Today" app shortcut (?today=1).

Multiple photos: posts take up to 6 photos, shown as a swipeable gallery with a swipeable lightbox.

Media and calls: media.js (video posts, voice posts, voice messages stored in IndexedDB), calls.js (simulated voice/video calls with real mic and camera, call history, incoming calls).

## Need AI (ai.js)
The flagship assistant. Built-in local engine: app help, post drafts, tone rewrites, hashtags, feed summary, people finder, icebreakers, stats. Entry points: Need AI chip above the feed, profile menu, the Need AI chat (DM), "Ask Need AI" in a post menu, and the Polish/Friendlier/Shorter/Hashtags/Ideas chips in the composer.

### Connecting a model
Open Need AI, tap the gear, and enter an endpoint URL. The app POSTs JSON `{ "system": "...", "messages": [{"role":"user|assistant","content":"..."}] }` and expects `{ "reply": "..." }` (OpenAI-style `choices[0].message.content` also works). Questions the built-in engine cannot answer go there first. Keep API keys on your server, never in the browser, and allow CORS from the app's origin.

## Post colour
Posts are dark grey (#333) cards with white text in both themes (CSS block "Post colour" at the end of index.css). Delete it to return to the light grey cards.

Post header shows name, then @handle · short time (now, 5m, 3h, 2d, Nov 12).

## Helectric standard version: rail tools mode (rails.js)
Tap the Helectric logo to switch the rail circles between people and 20 tool shortcuts. Press and hold a tool circle to see what it does. The mode is remembered.

## Monochrome rail tools & post colour
- Tapping the hh! logo flips the rail tiles to monochrome line icons (white circle with black icon in light mode, black circle with white icon in dark mode).
- Posts are white in light mode; dark grey (#333) only in dark mode.

## Online dots, status rings, nested comments, groups, pages, creator hub
- online.js: green online dot and gradient/grey status ring on rail tiles (people mode). Demo data until a backend exists.
- systems.js: threaded comments (replies up to 3 levels, collapsible), Groups, Pages, Creator Hub (balance, tiers, tips) — opened from the menu. Simulated, stored in localStorage (need.threads, need.groups, need.pages, need.mon).

## Feed recommendation cards (recs.js)
- Inserted between feed posts: "People you may know" (Follow / dismiss), "Friend requests" (Accept / Delete, plus friends row), "Communities for you" (Join groups, Follow pages).
- Demo suggestions from the local people list; accepting a friend or following updates `need.follows` and `need.friends`.

## Community pages (community.js)
- Groups and Pages open as dedicated full-screen pages (browser back / Esc closes). Opened from the menu, feed cards, or the lists.
- Groups: create/edit/delete, join/leave/request (private), invite, posts (like, comment, pin, delete, report), members (search, approve/decline requests, make mod/admin, remove), events (create, RSVP, delete), files (upload, delete), rules, reports queue.
- Pages: create/edit/delete, follow, posts as the page, shop (add/remove products, cart, simulated checkout), reviews (rate, edit, delete), insights, verification request.
- All stored in localStorage `need.cm`; payments and invites are simulated.

## Post icons & appearance variants
- Post like / comment / share use clean line icons (CSS masks, follow the text colour; heart fills pink when liked). No round backgrounds.
- Settings > Appearance: White styles (Classic white, Warm paper, Cool mist, Blush) and Dark styles (Standard, AMOLED black, Midnight blue, Espresso). Saved in `need.lightVariant` / `need.darkVariant`.

## Splash, skeletons, lazy loading (loading.js)
- Branded splash (hh! logo, tagline, loader) ~1.1s on every cold start; themed to the active style. Respects reduced motion.
- Skeleton post cards shimmer in the feed until content is ready; rail tiles shimmer until their images load; post images fade in.
- Lazy loading: post images/avatars below the first post use `loading="lazy"` + async decode; later posts use `content-visibility:auto`.
- The like icon is the lightning bolt (outline, filled pink when liked).

## Personal profile page (profilepage.js)
- Profile sheet > "My profile page" opens a full-screen page (back / Esc closes).
- Page: cover, photo, bio, location, website, links, interests, level/streak/badges, stats, completeness meter, tabs: Posts (pin, open, delete), Media, Likes, Saved, About, Activity.
- Edit profile (full page): photo, cover (gradient or upload), name, username (validated), bio, location, website, pronouns, birthday, interests, up to 4 links; discard-changes guard.
- Privacy & visibility: private account, who can message, online status, show likes / following / activity / birthday; "View as a visitor" preview; share profile (link + code); download my data (JSON); reset profile page.
- Stored in localStorage `need.profilePage` (+ existing `need.profile` for name, handle, bio, location, photo).

## Notification center & search upgrades (hub.js)
- Bell opens a full-screen Notification center: filters (All, Unread, Likes, Replies, Follows, Messages, Groups & pages, Other), day groups, grouped likes ("A, B and 3 others"), Follow back / Reply actions, per-item menu (read/unread, delete with undo, mute person, turn off type), Mark all read, Clear all (undo).
- Settings (gear): per-type switches, pause 1h/8h/24h, quiet hours, in-app banners, muted people, test notification. Stored in `need.notifPrefs`, `need.notifMuted`, `need.notifDeleted`.
- Groups, pages, orders, friends and reviews now create notifications (simulated, delayed). Private group requests are auto-approved after ~9s.
- Search: new Groups and Pages scopes, filters (Top/Latest, Photos, Video, Following), Save search, saved searches, trending with counts, explore groups & pages.

## Typography (Facebook-style)
Roboto (Segoe UI / Helvetica fallback), bold 27px names, 17-18px body, grey secondary text (`--fb-sec`), blue selected tabs, semi-bold buttons. Rules are the last blocks in `index.css`.

## Profile cover photo
The cover now has a direct "Add cover photo" / "Edit cover" button (opens the photo picker immediately) and a 🎨 button for gradient covers.

## DMG upgrade (delete-content, vawulence layer)

New files: `dmg.js`, `powers.js`, `dmg.css` (loaded from `index.html`, cached by `sw.js`). Everything is demo data in `localStorage` (`need.dmg`, `need.powers`).

- **Delete a post** -> choose **DMG-delete** (free, goes to the Graveyard, +10 DMG Points, becomes an artifact) or **OD · Object Deletion** (permanent, nothing kept).
- **DMG screen** (💀 chip in the feed, or menu): rank (Mortal, Ghost, Reaper, Gatekeeper), points, power, tabs for My graveyard (Restore / Erase forever), The Gate (other people's deleted posts, demo data) and Artifacts.
- **Icons:** Like is the lightning bolt, Dislike is the same bolt flipped upside down, Goldlike is a golden thumbs up (buy one, send it, the creator earns $1; demo wallet starts with 1).
- **Powers** (assigned at random on first sign-in; switch any time from the power chip for testing):
  - Incrementor: first tap likes, every further tap adds one more like.
  - Decrementor: tap 🧛 to steal one like into your stash, tap 🎁 to give one away.
  - Necromancer: The Gate is open in DMG.
  - Mortal: no power.
- Reset: clear the site data, or use "Reset stash and wallet" in the power switch.

Not built yet: DMG for comments and statuses, APE Lab, Electric Hender, Angel and Transformer powers, daily power limits.

## v15 changes
- Following tab no longer shows only your own posts: with no follows it falls back to suggested posts from everyone.
- Goldlike pill moved to the top of each post (next to the ... menu). Action icons are larger.
- Each power has its own accent colour, feed strap with stats, and Necromancer 👁️ badges on posts.
- Demo offer: 1 free Goldlike from Helectric Hender (official). Wallet now starts at 0. "Reset stash and wallet" re-opens the offer.

## v16 changes
- Steal/Give buttons removed from posts. Decrementor: the dislike bolt steals a like into your stash; tap 👍 on another post to give it.
- 8 random posts from other users are mixed into For you and Following on every load.

## v17 changes
- Powers and Goldlike wired into profiles: your profile shows your power (tap to switch) and wallet; other people's profiles get "Send Goldlike" (opens the wallet when empty) and, for Necromancers, "Peek at deleted".

## v18 pages (pages.js)
Goldlike, Grid Contract, Payment (demo, no card entry), Necromancer, Incrementor, Decrementor and DMG pages. Open from the menu ("🧭 Hender pages"), by tapping the power strap in the feed, or the 👍 wallet chip. `NeedApp.openPage('payment')` opens one directly.

## v19 onboarding (onboard.js)
Day 1: APE -> random power reveal -> welcome gifts (1 Goldlike + 1 Necro Peek) -> three lesson posts from @hender_official (Necro Peek, Like vs Goldlike, first selfie; $1 welcome bonus 10s after the selfie) -> done.
Day 3 (after 2 days, or menu "Test: jump to Day 3"): Level 2, VV City, Medium (free Danfo), GTG grid, fees (all shown openly), summary.
Menu: VV City, Medium, GTG Grid (locked until Day 3), "Test: replay onboarding".
Not built: phone OTP login (needs an SMS provider), Day 7 Electric Hender and Marketplace.

## v20 Day 7 (day7.js)
Level 3, Electric Hender fuel (20 free, Danfo costs 5 per trip), fuel animation + trip, Marketplace (escrow story, 10% fee shown, jobs per power, Hender's $2 first job), Day 7 summary. Menu: Electric Hender, Marketplace, Necromancer levels, "Test: jump to Day 7". Necromancers also see "See deleted version" on one demo post.
Not built on purpose: paying to keep secrets (extortion), jobs to expose private people's deleted posts.

## v21 Powers rail (rails.js)
Tap the Helectric logo to cycle the rails: people -> tools -> powers -> people. Powers mode puts shortcuts to the new features on the rail circles (my power, Goldlike, wallet, payment, the three power pages, DMG, The Gate, contracts, VV City, Medium, GTG, Electric Hender, Marketplace, all pages). Ring colour follows your current power. Long-press shows what each does.

## v22 Mature look + Instagram-style posts
mature.css: neutral palette, hairline borders, flat cards, deep wine accent (#9b1b3f), black/white buttons, light and dark. ig.js + mature.css: Instagram-style post (header with avatar ring and handle, edge-to-edge media, icon row, likes line, caption with author name, "View all N comments", time). Double-tap a photo to like.

## v23 Reshare, follow grid, in-feed chat
- reshare.js: 🔁 button on every post. Reshare now or with a thought; shows a quote card of the original and a reshare count.
- recs.js: People you may know is now a 2-column card grid (cover, overlapping avatar, headline, mutual friends, Follow -> Pending -> accepted, dismiss, Show more).
- feedchat.js: a chat box appears after the post you last viewed when a new message arrives, and you can reply right there. Demo messages arrive every ~45s.

## Prototype maintenance (v23 repair pass)
- `npm run check` validates JavaScript syntax and every local script, stylesheet and image reference in `index.html`.
- `npm run prepare-web` builds the complete Capacitor `www` folder from the actual HTML references and the full `assets/` directory. This avoids the earlier partial-copy issue where Android builds omitted feature modules.
- `bash build-apk.sh` (or `npm run apk`) runs checks, prepares the web bundle, creates the Android project when needed, syncs Capacitor and builds a debug APK.
- DMG snapshots now retain the post's supported content fields (including video/audio references, poll data and comments) for restoration. When localStorage is full, the app no longer deletes image data from its live in-memory Graveyard just to retry saving; it warns that a compact persisted copy may omit image previews.
- The Gate entries are fictional demo examples. They are not real users' deleted content and do not demonstrate a live public archive or consent workflow.

This remains a front-end prototype. Authentication, cross-device persistence, live multiplayer, payments, creator payouts, consent enforcement and server-side Power validation are not implemented.


## Prototype maintenance checks

Run `npm run check` before sharing a build. It checks JavaScript syntax, local assets referenced by `index.html`, the service-worker precache list, and the DMG media preservation/cleanup wiring. Run `npm run prepare-web` to regenerate the complete Capacitor `www` bundle. For Android, use `bash build-apk.sh` in an environment with Node.js, JDK 17+, Android SDK and Gradle prerequisites.

DMG-delete intentionally preserves video and voice blobs while a post remains recoverable in the Graveyard. OD and explicit permanent erasure remove those blobs. This is prototype behaviour using local IndexedDB, not a server-backed recovery guarantee.

### DMG v2 prototype notes
The DMG screen now includes My Graveyard, The Gate, Artifacts and Privacy tabs. The Privacy tab stores a local demo preference only; it does not publish content or provide real access control. The Gate remains fictional sample data. A production implementation must use item-level consent, revocation, server-side authorization and explicit retention rules.


## DMG v2.1 artifact details
The DMG Artifacts tab now lists archived post artifacts. Selecting an item opens a prototype detail record with a generated DMG reference, origin label, content type, archive date, media-reference summary, lifecycle history and an APE implementation-status note. Archive, restore and erase actions are recorded in a bounded local activity history. These records are local prototype metadata only; they are not server-verified provenance, GridID ownership certificates or production audit logs.

Run `npm run check` after changes. The checks validate JavaScript syntax, local HTML references, service-worker precache entries and key DMG lifecycle/privacy/artifact behaviours.


## Helectric integration milestone (prototype)

- `grid.js`: local GridID, Energy, GSA, RTA-ready state, Uptime/Downtime, current Power and current Virtualverse location. The model is local-only and intended to test concepts, not represent a server-authoritative Grid.
- `guild-ape.js`: Guild discovery/joining and a local Guild operation demonstration; APE Lab projects can advance DMG artifacts through Recovered → Puzzle Assembly → Stability Check → Design Integration → GridID Registration. These are workflow states only; no real puzzle-stability computation or ownership certification is performed.
- `virtualverse.js`: inserts three Gamicize Posts into the normal feed for Central District, Guild Headquarters and APE Engineering Lab. Each post opens a location-entry flow and updates the local current-location state. The current prototype does not render a 3D world or support multiplayer movement.
- `dmg.css`: includes the Helectric violet/blue identity and responsive styling for Grid, Guild, APE and Gamicize surfaces.

The new Grid, Guild, APE and Virtualverse systems use local browser storage. Treat all identities, Energy, GSA, memberships, operations, artifact progress and location state as demonstration data only.

## v24 Mature look for Grid, Guild, APE Lab and Virtualverse
mature.css now restyles the Helectric screens (Grid, Guilds, APE Lab, Gamicize posts, location sheet) to the neutral light/dark style. Fixed Gamicize posts rendering their badge and Enter World button twice. Built from Need-AI-v23-Helectric-Integration-Reverted.

## v25 Grid/Guild/Virtualverse shortcuts + full-screen sheets
- Powers rail and Hender pages now include Grid, Guilds & APE Lab and Virtualverse.
- All modal sheets open full screen with a back arrow and slide in from the right. Small action menus (post options, confirmations) stay as compact bottom sheets (class action-sheet).

## v27
- Offer card, power strap, DMG tip and first lessons moved out of the feed into their own **Hender** tab (hubtab.js) with a numeric badge (unclaimed gift + open lessons + DMG tip).
- Status viewer restyled Reels-style: full-bleed media, right icon rail (like, comment, reshare, Goldlike, share, save, more), creator + Follow, caption, audio line, sound toggle, swipe up for next person.
- Facebook-style composer removed; centre ⚡ Create button in the bottom nav (create.js).

## v28
- Post caption now sits above the action icons. sfx.js adds sounds (Incrementor rise, Decrementor fall, scary DMG). New SVG bell icon. The generated www/ folder is no longer shipped (npm run prepare-web rebuilds it), which cuts the zip size.

## v29
- necro.js: Necromancer gets The Deep. Dark crypt theme, tab renamed The Deep, deleted posts (fictional samples) mixed into the feed, Everything / Deleted only switch. Reverts when power changes.

## v30
- powerfeed.js: Incrementor 'Amplify' and Decrementor 'Siphon' feeds (theme colour, tab name, banner with stats, filter to posts you boosted / stole from).

## v31
- powershare.js: DMG locked for non-Necromancers (lock sheet, chip shows lock). 'Share what you just did?' prompt after Incrementor boost / Decrementor dislike. Necromancers can reshare deleted posts publicly (normal posts with full icons, visible to every power, persisted in need.sharedDead).
- Colours swapped: Decrementor green, Necromancer purple. The Deep now follows light/dark theme.

## v32
- Bottom nav is now fixed to the screen bottom, uses dvh and safe-area insets so mobile Chrome's address bar can't push it off (Vercel issue). Added viewport-fit=cover.

## v33
- Favicon set (favicon.ico, 32/48 PNG, apple-touch-icon), page title/description, Open Graph + Twitter link-preview tags with a 1200x630 og-image, manifest renamed Helectric Hender. For link previews to work on chat apps, change the og:image/twitter:image paths in index.html to your full https URL.

## v34
- railsx.js: rails rest after 6s without use (logo keeps a pulsing dot); tap the hh logo to bring them back, tap again to switch modes. Rail circles show a status ring (colour = unseen, grey = seen). Tap a circle with a status to open the status/reel viewer, otherwise the profile opens. About 1 in 4 people has no status in the demo. Tapping a name in the viewer opens that profile.
- necro.js: renamed Deep Feed. Depth filter (fresh/cold), tag filter, 'How it works' sheet, owner-consent flow before a public reshare (demo answers simulated).

## v35
- Amplify (Incrementor) and Siphon (Decrementor) feeds expanded: third filter (Needs a boost / Heavy likes) and a How it works sheet.
- Reels/status download: ⬇ button and 'Download with watermark' in the more menu save a PNG with the Helectric Hender logo and the creator's @username burned in.

## v36
- welcome.js/welcome.css: new welcome screen (neon Virtualverse skyline, hh! logo, 5 swipeable intro slides, Get Started opens Sign up, Log In opens Log in). Shows whenever there is no session.
