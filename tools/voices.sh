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
