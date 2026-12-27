#!/bin/bash
# AI ilə yaradılmış tək wav-ı ayrı xəbərdarlıqlara bölür. usage: split_voice.sh voice.wav out_dir
while read -r n a b; do ffmpeg -nostdin -y -loglevel error -ss $a -to $b -i "$1" -ac 1 -af "highpass=f=160,lowpass=f=6500,acompressor=threshold=-20dB:ratio=3:makeup=2,loudnorm=I=-15:TP=-1.5,aresample=32000" -c:a libvorbis -q:a 4 "$2/v_$n.ogg"; done <<L
1000 0 0.98
500 1.90 2.76
100 3.90 4.71
50 6.05 6.64
40 7.87 8.42
30 9.47 9.97
20 10.72 11.30
10 11.49 12.01
retard 13.06 13.75
min 14.46 15.26
sink 16.14 16.98
pullup 17.72 18.22
stall 19.03 19.68
gear 20.76 22.10
flaps 22.91 24.44
over 25.10 25.93
apd 26.78 28.78
L
