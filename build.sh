#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
: "${sdk:?Set ANDROID_HOME to your installed Android SDK}"
sdk="$(cd "$sdk" && pwd)"
tools="$sdk/build-tools/${BUILD_TOOLS:-36.1.0}"
android="$sdk/platforms/android-36/android.jar"
app=app/src/main
out=build
rm -rf "$out"/{classes,generated,dex}
mkdir -p "$out"/{classes,generated,dex}
"$tools/aapt2" compile --dir "$app/res" -o "$out/res.zip"
"$tools/aapt2" link -o "$out/base.apk" -I "$android" --manifest "$app/AndroidManifest.xml" --java "$out/generated" -A "$app/assets" -0 pcm -0 webp "$out/res.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -encoding UTF-8 -bootclasspath "$android:$tools/core-lambda-stubs.jar" -d "$out/classes" $(find "$app/java" "$out/generated" -name '*.java')
"$tools/d8" --release --min-api 26 --lib "$android" --output "$out/dex" $(find "$out/classes" -name '*.class')
(cd "$out/dex" && zip -q -0 ../base.apk classes.dex)
"$tools/zipalign" -f -p 4 "$out/base.apk" "$out/aligned.apk"
if [[ -z "${DS_STORE:-}" ]]; then
 DS_STORE="$PWD/.private/dreamscape.p12"
 mkdir -p .private
 chmod 700 .private
 if [[ ! -f "$DS_STORE" ]]; then
  (umask 077; openssl rand -hex 32 > .private/pass)
  keytool -genkeypair -alias dreamscape -storetype PKCS12 -keyalg RSA -keysize 3072 -validity 10950 -keystore "$DS_STORE" -storepass:file .private/pass -dname "CN=Dreamscape, O=Rebelware"
 fi
 export DS_PASSWORD="$(cat .private/pass)"
fi
"$tools/apksigner" sign --v4-signing-enabled false --ks "$DS_STORE" --ks-pass env:DS_PASSWORD --out "$out/Dreamscape.apk" "$out/aligned.apk"
"$tools/apksigner" verify --verbose "$out/Dreamscape.apk"
"$tools/zipalign" -c -p 4 "$out/Dreamscape.apk"
echo "Created $out/Dreamscape.apk"
