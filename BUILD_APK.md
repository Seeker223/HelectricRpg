# Building the Need AI APK

## Option A: on your computer (about 5 minutes)
1. Install Node 18+, JDK 17 and Android Studio (it installs the Android SDK).
2. In this folder run: `./build-apk.sh` (Windows: `bash build-apk.sh` from Git Bash).
3. The APK is at `android/app/build/outputs/apk/debug/app-debug.apk`.
   Copy it to your phone and open it (allow "install unknown apps" when asked).

If you prefer a GUI: run `npm install && npm run prepare-web && npx cap add android && npx cap sync android && npx cap open android`, then Build > Build APK(s) in Android Studio.

## Option B: no build tools
Install it straight from the browser as a PWA: open the site over HTTPS in Chrome on Android, menu > "Install app".
Or upload this folder to https://www.pwabuilder.com to get a signed Android package.

For Play Store release, build a signed release (Build > Generate Signed Bundle / APK) with your own keystore.
