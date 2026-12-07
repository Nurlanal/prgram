#!/usr/bin/env bash
# Builds a signed, installable APK without Gradle, using the Android build tools from Ubuntu packages:
#   apt-get install aapt apksigner dalvik-exchange zipalign android-sdk-platform-23 openjdk-17-jdk
set -euo pipefail
cd "$(dirname "$0")"
SDK=${ANDROID_SDK:-/usr/lib/android-sdk}
JAR=$SDK/platforms/android-23/android.jar
DX=${DX:-$SDK/build-tools/debian/dx}
OUT=build
APK_NAME=OrbTemple.apk
KS=${KEYSTORE:-android/orbtemple.keystore}
KS_PASS=${KEYSTORE_PASS:-orbtemple}

rm -rf "$OUT"; mkdir -p "$OUT"/{gen,classes,dex,assets/www}
echo "[1/6] assets"; cp -r web/index.html web/css web/js "$OUT/assets/www/"
echo "[2/6] R.java"; aapt package -f -m -J "$OUT/gen" -M android/AndroidManifest.xml -S android/res -I "$JAR"
echo "[3/6] javac"
if ! javac -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$JAR" -d "$OUT/classes" \
     $(find "$OUT/gen" android/src -name '*.java') > "$OUT/javac.log" 2>&1; then
  cat "$OUT/javac.log"; echo "javac failed"; exit 1
fi
echo "[4/6] dex"; "$DX" --dex --output="$OUT/dex/classes.dex" "$OUT/classes"
echo "[5/6] package"
aapt package -f -M android/AndroidManifest.xml -S android/res -A "$OUT/assets" -I "$JAR" -F "$OUT/unsigned.apk"
(cd "$OUT/dex" && aapt add ../unsigned.apk classes.dex >/dev/null)
zipalign -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
echo "[6/6] sign"
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass "$KS_PASS" -keypass "$KS_PASS" -alias orbtemple \
    -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Orb Temple, O=Orb Temple, C=AZ" >/dev/null 2>&1
fi
apksigner sign --ks "$KS" --ks-pass "pass:$KS_PASS" --ks-key-alias orbtemple --out "$OUT/$APK_NAME" "$OUT/aligned.apk"
apksigner verify --verbose "$OUT/$APK_NAME" | head -5
ls -l "$OUT/$APK_NAME"
