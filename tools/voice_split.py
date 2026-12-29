"""Pauzalı uzun yazını replikalara ayırır: python3 tools/voice_split.py fayl.wav ad1 ad2 ... → assets/private/voice/*.mp3"""
import re, subprocess, sys
from pathlib import Path
src, names = sys.argv[1], sys.argv[2:]
O = Path(__file__).resolve().parent.parent / 'assets/private/voice'; O.mkdir(parents=True, exist_ok=True)
ff = lambda *a: subprocess.run(['ffmpeg', '-hide_banner', '-y', *a], capture_output=True, text=True).stderr
D = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout)
t = ff('-i', src, '-af', 'silencedetect=n=-35dB:d=1.6', '-f', 'null', '-')
S = [float(x) for x in re.findall(r'silence_start: ([-\d.]+)', t)]; E = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', t)]
E += [D] * (len(S) - len(E)); seg, p = [], 0.
for a, b in zip(S, E):
    if a - p > .25: seg.append((p, a))
    p = b
if D - p > .25: seg.append((p, D))
if len(seg) != len(names): sys.exit(f'{len(seg)} parça, {len(names)} ad: ' + ' '.join(f'{a:.1f}-{b:.1f}' for a, b in seg))
for (a, b), n in zip(seg, names):
    cut = ['-ss', f'{max(0, a - .12):.3f}', '-t', f'{min(D, b + .22) - max(0, a - .12):.3f}', '-i', src]
    m = float(re.search(r'mean_volume: ([-\d.]+)', ff(*cut, '-af', 'highpass=f=70,volumedetect', '-f', 'null', '-'))[1])
    ff(*cut, '-af', f'highpass=f=70,volume={-17 - m:.1f}dB,alimiter=limit=0.85:level=0,afade=t=in:d=0.02,areverse,afade=t=in:d=0.08,areverse', '-ar', '44100', '-ac', '1', '-b:a', '64k', '-map_metadata', '-1', str(O / (n + '.mp3')))
    if not (O / (n + '.mp3')).exists(): sys.exit('yazılmadı: ' + n)
    print(f'{n:18} {a:6.2f}-{b:6.2f}  {b - a:.2f} s  {m:.1f} dB')
