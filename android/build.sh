#!/bin/bash
# APK yığımı (Ubuntu/Debian): sudo apt install android-sdk-platform-23 aapt apksigner zipalign dalvik-exchange default-jdk
# İstifadə: android/build.sh [oyun.html]   → android/build/son-muqavimet.apk
set -euo pipefail
D=$(cd "$(dirname "$0")" && pwd); GAME=$(realpath "${1:-$D/../index.html}"); cd "$D"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
B=build; rm -rf $B/obj $B/assets $B/*.apk $B/classes.dex; mkdir -p $B/obj $B/assets; cp "$GAME" $B/assets/index.html
# yükləmə musiqisi (yalnız tam versiyada)
[[ "$GAME" == *son-muqavimet*.html && -f ../assets/private/loadmus.ogg ]] && cp ../assets/private/loadmus.ogg $B/assets/load.ogg
# hərbi forma, dublyaj və şəhər mərkəzi (yalnız tam versiyada)
[[ "$GAME" == *son-muqavimet*.html && -f ../assets/private/forma.js ]] && { mkdir -p $B/assets/assets/private; for f in forma.js menu.webm menu.mp4; do [[ -f ../assets/private/$f ]] && cp ../assets/private/$f $B/assets/assets/private/; done; true; }
rm -rf $B/stub; mkdir -p $B/stub; javac -nowarn --release 8 -cp "$JAR" -d $B/stub $(find stub -name '*.java') 2>&1 | grep -v '^warning\|^Note\|^Picked\|^[0-9]* warning' || true
# xəta gizlənmir: kod yığılmasa, skript dayanır (əvvəl köhnə classes.dex APK-ya düşə bilirdi)
javac -nowarn --release 8 -cp "$JAR:$B/stub" -d $B/obj $(find src -name '*.java') > $B/java.log 2>&1 || { cat $B/java.log; exit 1; }
dalvik-exchange --dex --output=$B/classes.dex $B/obj > $B/dex.log 2>&1 || { cat $B/dex.log; exit 1; }
[[ -s $B/classes.dex ]] || { cat $B/dex.log; echo 'classes.dex yaranmadı'; exit 1; }
# ikon: tam versiyada assets/private/icon/res açıq ikonu əvəz edir
rm -rf $B/res; cp -r res $B/res; if [[ "$GAME" == *son-muqavimet*.html && -d ../assets/private/icon/res ]]; then cp -r ../assets/private/icon/res/. $B/res/; fi
# yoxlama demosu ayrıca tətbiq kimi quraşdırılır (oyunun və irəliləyişin üstünə yazmır)
X=(); [[ "$GAME" == *-yoxla.html ]] && { X=(--rename-manifest-package az.prgram.sonmuqavimet.yoxla); sed -i 's/>Dirəniş</>Dirəniş yoxlama</' $B/res/values/values.xml; }
[[ "$GAME" == *-atis.html ]] && { X=(--rename-manifest-package az.prgram.sonmuqavimet.atis); sed -i 's/>Dirəniş</>Dirəniş atış</' $B/res/values/values.xml; }
aapt package -f "${X[@]}" -M AndroidManifest.xml -S $B/res -A $B/assets -I "$JAR" -0 arsc -0 webm -0 mp4 -F $B/raw.apk
# configChanges += density (0x1000) | colorMode (0x4000): qatlanan telefon və "Ekran ölçüsü" ayarı oyunu yenidən başlatmasın
(cd $B && python3 - <<'P'
import struct, zipfile
a = struct.pack('<I', 0x40002FFC)
with zipfile.ZipFile('raw.apk') as z, zipfile.ZipFile('raw2.apk', 'w') as o:
    for i in z.infolist():
        d = z.read(i)
        if i.filename == 'AndroidManifest.xml':
            assert d.count(a) == 1, 'configChanges tapılmadı'
            d = d.replace(a, struct.pack('<I', 0x40007FFC))
        o.writestr(i, d, i.compress_type)
    o.write('classes.dex', compress_type=zipfile.ZIP_DEFLATED)
P
mv raw2.apk raw.apk)
zipalign -f -p 4 $B/raw.apk $B/aligned.apk
# imza açarı yalnız bu kompüterdə qalır (git-ə düşmür); yeniləmə üçün eyni açarı saxla
KEY=${KEYSTORE:-key.jks}; PASS=${KEYPASS:-sonmuqavimet}
[ -f "$KEY" ] || keytool -genkeypair -keystore "$KEY" -storepass "$PASS" -keypass "$PASS" -alias game -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Son Muqavimet" 2>/dev/null
apksigner sign --ks "$KEY" --ks-pass "pass:$PASS" --out $B/son-muqavimet.apk $B/aligned.apk
rm -f $B/raw.apk $B/aligned.apk $B/*.idsig; ls -l $B/son-muqavimet.apk
