#!/bin/bash
# İstifadəçinin verdiyi real heyvan səsləri (tools/ref/voices/*.mp3) -> game/audio/*.ogg
# mono 44.1 kHz, boşluqlar kəsilir, uclar yumşaldılır, səs səviyyəsi bərabərləşdirilir. audio.py-dən SONRA işlədilir.
set -e; cd "$(dirname "$0")"; I=ref/voices; O=../game/audio
v() { # ad mənbə başlanğıc son [sürət]
	local r=${5:-1} d; d=$(python3 -c "print(($4-$3)/${5:-1})")
	local pre="atrim=$3:$4,asetpts=PTS-STARTPTS,aformat=channel_layouts=mono,aresample=44100,highpass=f=70,asetrate=44100*$r,aresample=44100"
	local m; m=$(ffmpeg -hide_banner -i $I/$2.mp3 -af "$pre,volumedetect" -f null - 2>&1 | sed -n 's/.*mean_volume: \(.*\) dB/\1/p')
	local g; g=$(python3 -c "print(-17-($m))")
	ffmpeg -v error -y -i $I/$2.mp3 -af "$pre,volume=${g}dB,alimiter=limit=0.89:level=0,afade=t=in:d=0.012,afade=t=out:st=$(python3 -c "print($d-.09)"):d=0.09" -map_metadata -1 -c:a libvorbis -q:a 4 $O/$1.ogg
}
v inek   cow1 0 1.25;        v inek_b cow2 0.29 1.68
v dana   cow2 0.29 1.68 1.38 # dana: ikinci böyürtünün cavan (zil) variantı
v keci   goat 0 1.72;        v keci_b goat 2.34 3.27;   v keci_c goat 4.50 5.97
v at     horse 0 1.39
v xoruz  rooster 0 1.95;     v xoruz_b rooster_fun 0 1.56
# Mirişin "salam, sağol"u (sahibin verdiyi video klipdən): iki nida qalır, fon səsi zəiflədilir
[ -f $I/salam.wav ] && ffmpeg -v error -y -ss 0.25 -t 0.97 -i $I/salam.wav -af "highpass=f=140,afftdn=nr=12:nf=-28,loudnorm=I=-14:TP=-1.5:LRA=7,aresample=44100,afade=t=in:d=0.03,afade=t=out:st=0.87:d=0.10" -map_metadata -1 -ac 1 -c:a libvorbis -q:a 5 $O/m_salam.ogg
# Ağsaqqalların cavabı "xeyir ola, ay Miriş" (sahibin verdiyi video klipdən)
[ -f $I/xeyirola.wav ] && ffmpeg -v error -y -ss 0.12 -t 1.19 -i $I/xeyirola.wav -af "highpass=f=120,afftdn=nr=12:nf=-28,loudnorm=I=-14:TP=-1.5:LRA=7,aresample=44100,afade=t=in:d=0.03,afade=t=out:st=1.09:d=0.10" -map_metadata -1 -ac 1 -c:a libvorbis -q:a 5 $O/a_xeyir.ogg
# Yıxılanda "Ay Allah" (sahibin göndərdiyi səs)
[ -f $I/ayallah.mp3 ] && ffmpeg -v error -y -ss 0.03 -t 1.25 -i $I/ayallah.mp3 -af "highpass=f=90,acompressor=threshold=-30dB:ratio=3:attack=5:release=80:makeup=4,loudnorm=I=-14:TP=-1.5:LRA=7,aresample=44100,afade=t=in:d=0.02,afade=t=out:st=1.05:d=0.20" -map_metadata -1 -ac 1 -c:a libvorbis -q:a 5 $O/m_allah.ogg
# Sahibin endirdiyi real səslər (Pixabay). "_r" faylları repoda deyil; olmasa, audio.py-nin düzəltdiyi səs çalınır.
if [ -f $I/sheep.mp3 ]; then
v qoyun_r  sheep 0.09 1.03
v quzu_r   lamb 6.77 7.95;     v quzu_r2 lamb 17.70 18.76;   v quzu_r3 lamb 23.50 24.98
v essek_r  donkey 0.92 3.86
v it_r     dog 2.18 2.95;      v it_r2 dog 3.36 3.92;        v it_r3 dog 4.38 5.00
v toyuq_r  chicken 1.50 2.72;  v toyuq_r2 chicken 0.10 0.60; v toyuq2_r chicken 2.90 4.50 1.35 # hürkmüş: sürətli qaqqıltı
fi
# 28 Mall-ın qabağında Mirişlə ağsaqqalın söhbəti (sahibin göndərdiyi səs): üç parça; ilk 2 saniyə (sahibin istəyi) və boşluqlar atılır
if [ -f $I/dede.mp3 ]; then
	d() { ffmpeg -v error -y -ss $2 -t $3 -i $I/dede.mp3 -af "aformat=channel_layouts=mono,highpass=f=80,loudnorm=I=-15:TP=-1.5:LRA=7,aresample=44100,afade=t=in:d=0.02,afade=t=out:st=$(python3 -c "print($3-.08)"):d=0.08" -map_metadata -1 -c:a libvorbis -q:a 5 $O/$1.ogg; }
	d m_dede 4.02 2.48; d a_boyuk 8.30 3.15; d m_he 11.86 0.52
fi
