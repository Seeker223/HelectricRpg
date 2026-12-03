# Need AI v23 — Prototype repair pass

## Fixed
- Android/Capacitor web preparation now copies every local asset referenced by `index.html`, all feature scripts/stylesheets, the manifest, service worker and complete assets directory.
- Added `npm run check` for JavaScript syntax and local HTML asset-reference validation.
- APK command now uses the maintained `build-apk.sh` flow, including Android project creation when absent.
- DMG snapshots preserve additional post fields needed for restoration: media references, poll data, comments and extra likes.
- DMG restore guards against restoring a duplicate post ID.
- DMG localStorage quota fallback no longer mutates and permanently strips image data from the in-memory Graveyard records.
- The Gate's hard-coded entries are clearly identified as fictional sample content.
- Service worker cache version bumped to invalidate the previous app shell.

## Verification performed
- All 31 JavaScript files pass `node --check`.
- All local script, stylesheet and image references in `index.html` resolve in the project folder.
- `npm run prepare-web` completes and creates the Capacitor `www` bundle with all 52 HTML-referenced files plus assets.

## Not claimed as fixed / still outside this front-end pass
- Real authentication, server/database, cross-device sync and permissions.
- Actual payment processing, creator payouts or financial ledger.
- Real public DMG archive and author-consent enforcement.
- Backend-authoritative Power/DMG validation and anti-abuse controls.
- Full Android APK build execution (requires Android SDK, JDK and Gradle environment).


## Continued repair pass
- Fixed DMG media lifecycle: DMG-delete now preserves video/voice blobs in IndexedDB so restored posts can still play their media.
- Permanent OD continues to remove associated media; erasing a recoverable DMG record now explicitly deletes its stored video/voice blobs.
- Storage-pressure compact snapshots now retain lightweight video/audio blob identifiers and metadata instead of dropping those references. Image previews may still be omitted when browser localStorage is full.
- Added service-worker precache validation to `npm run check`; this catches missing files that would otherwise cause `cache.addAll()` to fail.
- Bumped the service-worker cache and registration query to v33.
- APK build script now runs the validation suite before preparing and syncing the Android project.

## Continued verification
- 31 JavaScript files pass syntax validation.
- All local HTML references and 74 service-worker precache entries resolve.
- DMG media-preservation and permanent-cleanup wiring passes the added regression check.
- Shell syntax for `build-apk.sh` passes.

## DMG v2 experience refinement
- Added a fourth DMG tab for Privacy with a local-only public-archive preference control.
- Made the prototype limitation explicit: the preference does not publish content or expose user records; production sharing requires item-level consent and server-side controls.
- Clarified that The Gate contains fictional sample entries, not real users' deleted content.
- Refined DMG visuals toward Helectric's violet/blue Grid identity, including improved rank hero, tabs, artifact tiers, cards, privacy controls and focus states.
- Hardened artifact counters against unknown or legacy tier values and migrated incomplete DMG state safely.
- Updated DMG asset query versions and service-worker cache to v34.


## DMG v2.1 — Artifact details and recovery provenance
- Added a unique prototype artifact reference to newly archived posts; legacy records receive a migration reference.
- Captures the originating account label, original content type, archive timestamp and attached-media reference summary.
- Added an Artifact Details view accessible from both the Graveyard and Artifacts tab.
- Added per-artifact lifecycle history for archive, restore and permanent erase actions.
- Added a bounded recent DMG activity log (latest 150 events) to the Artifacts tab.
- Added an explicit APE status disclosure: artifact assembly, Grid stability verification, GridID registration and ownership certification are not implemented in this prototype.
- Updated the artifact list, detail sheet, provenance timeline and responsive mobile layout.
- Bumped DMG asset versions and service-worker cache to v35.

## DMG v2.1 verification
- All 31 JavaScript files pass `node --check`.
- All HTML asset references and 74 service-worker precache entries resolve.
- DMG media lifecycle, local-only privacy, artifact detail/provenance and visual-layer regression checks pass.
- Browser interaction testing and Android APK compilation remain outstanding.


## Helectric integration milestone — Grid / Guild / APE / Virtualverse

- Added a local Grid foundation with stable GridID, Energy, GSA percentage, RTA-ready state, Uptime/Downtime, active Power state, synchronization history and current Virtualverse location.
- Added Grid panel and feed quick-access chip; social likes, authored posts, Guild operations, APE activity and Virtualverse entry contribute prototype Energy/GSA changes.
- Added Guild discovery, local join/leave state, member/level summaries and a demonstration Guild operation.
- Connected DMG artifact records to an APE Lab workflow: Recovered, Puzzle Assembly, Stability Check, Design Integration and GridID Registration.
- Added three Gamicize Posts to the ordinary feed: Helectric City Central District, Helectric Guild Headquarters and APE Engineering Lab.
- Added location entry sheets, current-location state and a Return to Feed action. The location session is a UI/state simulation, not a 3D renderer.
- Added Helectric concept art assets for the city, Grid and APE Lab; updated offline cache and validation checks.
- Added responsive styling for the new surfaces and quick navigation.

### Prototype boundaries

All new systems are local-only. GridID is not an authenticated identity; Energy/GSA are not server-authoritative; Guild membership and operations do not synchronize between users; APE stage changes do not perform puzzle matching or certify ownership; Gamicize Posts do not yet load an explorable 3D scene or multiplayer world. These boundaries are explicitly disclosed in the UI.
