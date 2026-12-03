#!/usr/bin/env bash
# Builds a debug APK of Need AI. Needs: Node 18+, JDK 17+, Android SDK (ANDROID_HOME set).
set -euo pipefail
cd "$(dirname "$0")"
npm install
npm run check
npm run prepare-web
[ -d android ] || npx cap add android
npx cap sync android
(cd android && ./gradlew assembleDebug)
echo
echo "APK: $(pwd)/android/app/build/outputs/apk/debug/app-debug.apk"
