"""Sahibin göndərmədiyi səslərin nömrələnmiş videosu: python sound_list.py <çıxış.mp4>"""
import subprocess, sys, os, tempfile
from PIL import Image, ImageDraw, ImageFont
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../game'); A = R + '/audio/'; F = [f'{R}/fonts/{f}' for f in sorted(os.listdir(R + '/fonts')) if f.endswith('.ttf')]
L = [('music', 'Fon musiqisi', 'bütün oyun', 7), ('amb_day', 'Gündüz: quşlar, külək', 'gündüz fonu', 6), ('amb_night', 'Gecə: cırcırama', 'gecə fonu', 5), ('rain', 'Yağış', 'yağışlı havada', 4), ('goy', 'Göy gurultusu', 'tufanda', 4.2),
     ('traktor', 'Traktor mühərriki', 'traktor yaxınlaşanda', 3), ('siqnal', 'Traktor siqnalı', 'traktor yaxınlaşanda', 1.5), ('zeng', 'Velosiped zəngi', 'velosipedli yaxınlaşanda', 1.6), ('dana', 'Dana', 'dana yola çıxanda', 1.6),
     ('step0', 'Qaçış addımı', 'Miriş qaçanda', 1.2), ('jump', 'Tullanma', 'tullananda', 1.3), ('slide', 'Sürüşmə', 'sürüşəndə', 1.4), ('crash', 'Yıxılma zərbəsi', 'yıxılanda', 1.5), ('bonk', 'Toxunma', 'yandan dəyəndə, çay gücü', 1.3),
     ('coin', 'Pul', 'pul yığanda', 1.3), ('power', 'Hədiyyə', 'nar, maqnit, çay, ürək', 1.5), ('record', 'Yeni rekord', 'rekord vuranda', 2.2), ('over', 'Oyun bitdi', 'canlar qurtaranda', 2.4), ('click', 'Düymə', 'düyməyə basanda', 1.2)]
with tempfile.TemporaryDirectory() as T:
    P = []
    for i, (f, n, w, d) in enumerate(L, 1):
        im = Image.new('RGB', (720, 720), '#3a2616'); g = ImageDraw.Draw(im)
        for t, y, s, c in ((str(i), 240, 200, '#ffc23c'), (n, 450, 50, '#fff3da'), (w, 530, 34, '#c9b48e')): g.text((360, y), t, font=ImageFont.truetype(F[0], s), fill=c, anchor='mm')
        im.save(f'{T}/{i}.png'); d += .6
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-i', f'{T}/{i}.png', '-i', f'{A}{f}.ogg', '-af', f'loudnorm=I=-18:TP=-2,aresample=44100,apad,afade=t=out:st={d - .6}:d=0.4', '-t', str(d), '-r', '10', '-c:v', 'libx264', '-tune', 'stillimage', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ac', '2', f'{T}/{i}.mp4'], check=True); P.append(f"file '{T}/{i}.mp4'")
    open(T + '/l', 'w').write('\n'.join(P)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', T + '/l', '-c', 'copy', '-movflags', '+faststart', sys.argv[1]], check=True)
