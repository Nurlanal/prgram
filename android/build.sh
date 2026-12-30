#!/bin/bash
# APK yığımı (Ubuntu/Debian): sudo apt install android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange default-jdk
# Manifest-də Android 7+ bayrağı (density) var, ona görə RES_JAR=<android-34/android.jar> ver (dl.google.com, platform-34)
# İstifadə: android/build.sh [oyun.html]   → android/build/son-muqavimet.apk
set -euo pipefail
D=$(cd "$(dirname "$0")" && pwd); GAME=$(realpath "${1:-$D/../index.html}"); cd "$D"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
B=build; rm -rf $B/obj $B/assets $B/*.apk; mkdir -p $B/obj $B/assets; cp "$GAME" $B/assets/index.html
# yükləmə musiqisi (yalnız tam versiyada)
[[ "$GAME" == *son-muqavimet*.html && -f ../assets/private/loadmus.ogg ]] && cp ../assets/private/loadmus.ogg $B/assets/load.ogg
# menyu videosu (yalnız tam versiyada)
[[ "$GAME" == *son-muqavimet*.html && -f ../assets/private/menu.webm ]] && { mkdir -p $B/assets/assets/private; cp ../assets/private/menu.webm ../assets/private/menu.mp4 $B/assets/assets/private/; [[ -f ../assets/private/forma.js ]] && cp ../assets/private/forma.js $B/assets/assets/private/; }
# RenderProcessGoneDetail API 26-dadır, android-23 paketində yoxdur: yalnız yığım üçün boş sinif (APK-ya düşmür)
rm -rf $B/stub; mkdir -p $B/stub; javac -nowarn --release 8 -d $B/stub $(find stubs -name '*.java') 2>&1 | grep -v '^warning\|^Picked\|^[0-9]* warning' || true
javac -nowarn --release 8 -cp "$B/stub:$JAR" -d $B/obj $(find src -name '*.java') 2>&1 | grep -v '^warning\|^Note\|^Picked\|^[0-9]* warning' || true
dalvik-exchange --dex --output=$B/classes.dex $B/obj 2>&1 | grep -v ^Picked || true
# ikon: tam versiyada assets/private/icon/res açıq ikonu əvəz edir
rm -rf $B/res; cp -r res $B/res; if [[ "$GAME" == *son-muqavimet*.html && -d ../assets/private/icon/res ]]; then cp -r ../assets/private/icon/res/. $B/res/; fi
# yoxlama demosu ayrıca tətbiq kimi quraşdırılır (oyunun və irəliləyişin üstünə yazmır)
X=(); [[ "$GAME" == *-yoxla.html ]] && { X=(--rename-manifest-package az.prgram.sonmuqavimet.yoxla); sed -i 's/>Dirəniş</>Dirəniş yoxlama</' $B/res/values/values.xml; }
[[ "$GAME" == *-atis.html ]] && { X=(--rename-manifest-package az.prgram.sonmuqavimet.atis); sed -i 's/>Dirəniş</>Dirəniş atış</' $B/res/values/values.xml; }
aapt package -f "${X[@]}" -M AndroidManifest.xml -S $B/res -A $B/assets -I "${RES_JAR:-$JAR}" -0 arsc -0 webm -0 mp4 -F $B/raw.apk
(cd $B && aapt add raw.apk classes.dex >/dev/null)
zipalign -f -p 4 $B/raw.apk $B/aligned.apk
# imza açarı yalnız bu kompüterdə qalır (git-ə düşmür); yeniləmə üçün eyni açarı saxla
KEY=${KEYSTORE:-key.jks}; PASS=${KEYPASS:-sonmuqavimet}
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass "$PASS" -keypass "$PASS" -alias game -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Son Muqavimet" 2>/dev/null
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --out $B/son-muqavimet.apk $B/aligned.apk
rm -f $B/raw.apk $B/aligned.apk $B/*.idsig; ls -l $B/son-muqavimet.apk
