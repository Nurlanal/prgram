#!/bin/bash
# APK yığımı (Ubuntu/Debian): sudo apt install android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange default-jdk
# İstifadə: android/build.sh [oyun.html]   → android/build/son-muqavimet.apk
set -euo pipefail
D=$(cd "$(dirname "$0")" && pwd); GAME=$(realpath "${1:-$D/../index.html}"); cd "$D"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
B=build; rm -rf $B/obj $B/assets $B/*.apk; mkdir -p $B/obj $B/assets; cp "$GAME" $B/assets/index.html
# yükləmə musiqisi (yalnız tam versiyada)
[[ "$GAME" == *son-muqavimet*.html && -f ../assets/private/loadmus.ogg ]] && cp ../assets/private/loadmus.ogg $B/assets/load.ogg
# hərbi forma, dublyaj və şəhər mərkəzi (yalnız tam versiyada)
[[ "$GAME" == *son-muqavimet*.html && -f ../assets/private/forma.js ]] && { mkdir -p $B/assets/assets/private; for f in forma.js menu.webm menu.mp4; do [[ -f ../assets/private/$f ]] && cp ../assets/private/$f $B/assets/assets/private/; done; true; }
rm -rf $B/stub; mkdir -p $B/stub; javac -nowarn --release 8 -cp "$JAR" -d $B/stub $(find stub -name '*.java') 2>&1 | grep -v '^warning\|^Note\|^Picked\|^[0-9]* warning' || true
javac -nowarn --release 8 -cp "$JAR:$B/stub" -d $B/obj $(find src -name '*.java') 2>&1 | grep -v '^warning\|^Note\|^Picked\|^[0-9]* warning' || true
dalvik-exchange --dex --output=$B/classes.dex $B/obj 2>&1 | grep -v ^Picked || true
# ikon: tam versiyada assets/private/icon/res açıq ikonu əvəz edir
rm -rf $B/res; cp -r res $B/res; if [[ "$GAME" == *son-muqavimet*.html && -d ../assets/private/icon/res ]]; then cp -r ../assets/private/icon/res/. $B/res/; fi
# yoxlama demosu ayrıca tətbiq kimi quraşdırılır (oyunun və irəliləyişin üstünə yazmır)
X=(); [[ "$GAME" == *-yoxla.html ]] && { X=(--rename-manifest-package az.prgram.sonmuqavimet.yoxla); sed -i 's/>Dirəniş</>Dirəniş yoxlama</' $B/res/values/values.xml; }
[[ "$GAME" == *-atis.html ]] && { X=(--rename-manifest-package az.prgram.sonmuqavimet.atis); sed -i 's/>Dirəniş</>Dirəniş atış</' $B/res/values/values.xml; }
aapt package -f "${X[@]}" -M AndroidManifest.xml -S $B/res -A $B/assets -I "$JAR" -0 arsc -0 webm -0 mp4 -F $B/raw.apk
# configChanges += density (0x1000) | colorMode (0x4000): qatlanan telefon və "Ekran ölçüsü" ayarı oyunu yenidən başlatmasın
(cd $B && unzip -qo raw.apk AndroidManifest.xml && python3 - <<'P'
import struct
b = open('AndroidManifest.xml', 'rb').read(); a = struct.pack('<I', 0x40002FFC)
assert b.count(a) == 1, 'configChanges tapılmadı'
open('AndroidManifest.xml', 'wb').write(b.replace(a, struct.pack('<I', 0x40007FFC)))
P
aapt remove raw.apk AndroidManifest.xml && aapt add raw.apk AndroidManifest.xml classes.dex >/dev/null && rm AndroidManifest.xml)
zipalign -f -p 4 $B/raw.apk $B/aligned.apk
# imza açarı yalnız bu kompüterdə qalır (git-ə düşmür); yeniləmə üçün eyni açarı saxla
KEY=${KEYSTORE:-key.jks}; PASS=${KEYPASS:-sonmuqavimet}
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass "$PASS" -keypass "$PASS" -alias game -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Son Muqavimet" 2>/dev/null
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --out $B/son-muqavimet.apk $B/aligned.apk
rm -f $B/raw.apk $B/aligned.apk $B/*.idsig; ls -l $B/son-muqavimet.apk
