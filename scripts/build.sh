#!/usr/bin/env bash
# Standalone Android SDK build for macOS/Linux. No Gradle cache or network needed.
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
if [[ ! -d "$SDK" ]]; then SDK="$HOME/Android/Sdk"; fi
if [[ -z "${JAVA_HOME:-}" && -d "/Applications/Android Studio.app/Contents/jbr/Contents/Home" ]]; then
    export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
fi
if [[ -n "${JAVA_HOME:-}" ]]; then export PATH="$JAVA_HOME/bin:$PATH"; fi
BT="$SDK/build-tools/${BUILD_TOOLS:-36.0.0}"
PLATFORM="$SDK/platforms/${PLATFORM_NAME:-android-37.0}/android.jar"
if [[ ! -f "$PLATFORM" || ! -x "$BT/aapt2" ]]; then
    echo 'Укажите ANDROID_HOME, PLATFORM_NAME и BUILD_TOOLS. См. README.' >&2; exit 1
fi
python3 scripts/pack.py
tmp="$(mktemp -d "$PWD/build/compile.XXXXXX")"
mkdir -p "$tmp"/{classes,gen,dex}
"$BT/aapt2" compile --dir android/res -o "$tmp/res.zip"
"$BT/aapt2" link -I "$PLATFORM" --manifest android/AndroidManifest.xml --java "$tmp/gen" \
  -A build/assets --version-code 2 --version-name 1.1 --min-sdk-version 26 --target-sdk-version 35 \
  -o "$tmp/app.apk" "$tmp/res.zip"
javac --release 11 -encoding UTF-8 -cp "$PLATFORM" -d "$tmp/classes" \
   android/src/app/worthly/*.java "$tmp/gen/app/worthly/R.java"
jar cf "$tmp/classes.jar" -C "$tmp/classes" .
"$BT/d8" --min-api 26 --lib "$PLATFORM" --output "$tmp/dex" "$tmp/classes.jar"
(cd "$tmp/dex"; zip -q -0 ../app.apk classes.dex)
"$BT/zipalign" -f -p 4 "$tmp/app.apk" "$tmp/aligned.apk"
# Local test certificate only. Never distribute the keystore.
if [[ ! -f build/debug.keystore ]]; then
    keytool -genkeypair -keystore build/debug.keystore -alias androiddebugkey \
      -storepass android -keypass android -keyalg RSA -keysize 2048 -validity 10000 \
      -dname "CN=Android Debug,O=Android,C=US"
fi
"$BT/apksigner" sign --ks build/debug.keystore --ks-pass pass:android --key-pass pass:android \
    --out build/Worthly.apk "$tmp/aligned.apk"
"$BT/apksigner" verify --verbose build/Worthly.apk
echo 'APK: build/Worthly.apk'
