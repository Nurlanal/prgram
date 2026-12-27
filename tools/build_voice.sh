#!/bin/bash
# EHTİYAT variant: kokpit səsləri espeak-ng ilə. Oyundakı fayllar Higgsfield AI səsindəndir (split_voice.sh). usage: build_voice.sh out_dir
O=$1; while IFS='|' read -r n t; do </dev/null espeak-ng -v en-gb-x-rp -s 165 -p 32 -a 170 -w /tmp/v.wav "$t"; ffmpeg -nostdin -y -loglevel error -i /tmp/v.wav -af "highpass=f=180,lowpass=f=5200,acompressor=threshold=-18dB:ratio=4:makeup=5,aresample=32000" -c:a libvorbis -q:a 4 "$O/v_$n.ogg"; done <<L
1000|one thousand
500|five hundred
100|one hundred
50|fifty
40|forty
30|thirty
20|twenty
10|ten
retard|retard
min|minimums
sink|sink rate
pullup|pull up!
stall|stall!
gear|too low, gear
flaps|too low, flaps
over|over speed
apd|autopilot disconnected
L
