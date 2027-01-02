#!/bin/bash
# Google Play yığımı (AAB): python3 tools/build.py play && android/build-aab.sh
# Lazımdır: ANDROID_JAR (android-36+), BUNDLETOOL (bundletool-all.jar), aapt2, dalvik-exchange, JDK. İmza: UPLOAD_KS, UPLOAD_PASS_FILE
set -euo pipefail
D=$(cd "$(dirname "$0")" && pwd); cd "$D"; GAME=../direnis-play.html; B=play-build; PKG=${PKG:-az.prgram.direnis}
: "${ANDROID_JAR:?android-36 android.jar yolu}" "${BUNDLETOOL:?bundletool-all.jar yolu}"
AAPT2=${AAPT2:-/usr/lib/android-sdk/build-tools/debian/aapt2}; KS=${UPLOAD_KS:-$D/upload-key.jks}; PF=${UPLOAD_PASS_FILE:-$D/upload-pass.txt}
[ -f "$GAME" ] || { echo 'əvvəl: python3 tools/build.py play'; exit 1; }
rm -rf $B; mkdir -p $B/{stub,obj,base/assets,base/dex,base/manifest}
cp "$GAME" $B/base/assets/index.html
# istifadəçinin menyu videosu və ikonu (repoda yoxdur)
V=../assets/private; [ -f $V/menu.webm ] && { mkdir -p $B/base/assets/assets/private; cp $V/menu.webm $V/menu.mp4 $B/base/assets/assets/private/; }
[ -f $V/loadmus.ogg ] && cp $V/loadmus.ogg $B/base/assets/load.ogg # yükləmə musiqisi (Pixabay, apalonbeats)
cp -r play-res $B/res; if [ -d $V/icon/res ]; then rm -rf $B/res/mipmap*; cp -r $V/icon/res/. $B/res/; fi
echo '{"compression":{"uncompressedGlob":["assets/**.webm","assets/**.mp4","assets/**.ogg"]}}' > $B/cfg.json
javac -nowarn --release 8 -cp /usr/lib/android-sdk/platforms/android-23/android.jar -d $B/stub $(find stub -name '*.java') 2>/dev/null || true
javac -nowarn --release 8 -cp "/usr/lib/android-sdk/platforms/android-23/android.jar:$B/stub" -d $B/obj $(find src -name '*.java') > $B/java.log 2>&1 || { cat $B/java.log; exit 1; }
dalvik-exchange --dex --output=$B/base/dex/classes.dex $B/obj
# mağaza manifesti: ayrıca paket adı, targetSdk 36, test ssenarisi yoxdur. Android 16 "geri" düyməsini köhnə üsulla versin (oyun onu özü idarə edir)
python3 - "$PKG" <<'P'
import re, sys
t = open('AndroidManifest.xml', encoding='utf8').read()
def sub(a, b, f=0):
    global t
    t, n = re.subn(a, b, t, flags=f); assert n == 1, a
sub(r'package="[^"]+"', f'package="{sys.argv[1]}"')
sub(r'targetSdkVersion="\d+"', 'targetSdkVersion="36"')
sub(r'android:name="\.MainActivity"', 'android:name="az.prgram.sonmuqavimet.MainActivity"')
sub(r'\s*<!-- Firebase.*?</intent-filter>', '', re.S)
sub(r'\s*<meta-data android:name="com\.google\.test\.loops"[^>]*/>', '')
sub(r'android:isGame="true"', 'android:isGame="true" android:appCategory="game" android:enableOnBackInvokedCallback="false"')
sub(r'configChanges="', 'configChanges="density|colorMode|')
open('play-build/AndroidManifest.xml', 'w', encoding='utf8').write(t)
P
$AAPT2 compile --dir $B/res -o $B/res.zip
$AAPT2 link --proto-format -o $B/base.apk -I "$ANDROID_JAR" --manifest $B/AndroidManifest.xml --min-sdk-version 21 --target-sdk-version 36 $B/res.zip
(cd $B/base && unzip -qo ../base.apk && mv AndroidManifest.xml manifest/ && zip -qr ../base.zip manifest dex res assets resources.pb)
java -jar "$BUNDLETOOL" build-bundle --modules=$B/base.zip --config=$B/cfg.json --output=$B/direnis.aab 2>&1 | grep -v '^Picked' || true
if [ ! -f "$KS" ]; then
  [ -f "$PF" ] || (umask 077; python3 -c "import secrets;print(secrets.token_urlsafe(18),end='')" > "$PF")
  keytool -genkeypair -keystore "$KS" -storetype PKCS12 -storepass:file "$PF" -alias upload -keyalg RSA -keysize 4096 -validity 10950 -dname "CN=Direnis" 2>/dev/null
fi
jarsigner -keystore "$KS" -storepass:file "$PF" -digestalg SHA-256 -sigalg SHA256withRSA $B/direnis.aab upload >/dev/null 2>&1
jarsigner -verify $B/direnis.aab 2>&1 | grep -v '^Picked' | head -2; ls -l $B/direnis.aab
