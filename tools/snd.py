"""Real CC0 yazılarından oyun səsləri: python3 -I tools/snd.py <endirilmiş qovluq> → assets/snd/*.mp3  (mənbələr: assets/snd/README.md)"""
import glob, subprocess, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, resample
S = Path(sys.argv[1]); O = Path(__file__).resolve().parent.parent / 'assets/snd'; R = 44100; T = {}
F = str(S / 'fire/x/Prepared SFX Library') + '/'
def rd(p, ch=1):
    p = glob.glob(glob.escape(str(S)) + '/' + p)[0] if not p.startswith('/') else p
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', str(ch), '-ar', str(R), '-f', 'f32le', '-'], capture_output=True).stdout, 'f4').astype('f8')
    return a.reshape(-1, ch) if ch > 1 else a
def lp(a, f, k='low'): return sosfilt(butter(2, f, k, fs=R, output='sos'), a, axis=0)
def speed(a, k): return resample(a, int(len(a) / k))
def onset(a, th=.12):  # ən ucadan 12%-ə çatan ilk nöqtə
    return max(0, int(np.argmax(np.abs(a) > np.abs(a).max() * th)) - 60)
def fade(a, i=.001, o=.05):
    a = a.copy(); n = max(1, int(i * R)); m = min(len(a), int(o * R)); a[:n] *= np.linspace(0, 1, n); a[-m:] *= np.linspace(1, 0, m) ** 2; return a
def level(a, rms, win=.15):  # əvvəlki sintez səsin ucalığına bərabərlə, pikləri yumşaq sıx
    a = lp(a, 45, 'high'); a = a / np.abs(a).max(); n = int(win * R); g = 1.
    for _ in range(40):
        b = np.tanh(a * g) / np.tanh(max(g, .8)); r = np.sqrt(np.mean(b[:n] ** 2))
        if r >= rms or g > 4: break
        g *= 1.08
    return b * min(1, rms / r) * .95
def out(n, a, br='80k', ch=1):
    p = O / (n + '.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', str(ch), '-i', '-', '-b:a', br, '-map_metadata', '-1', str(p)], input=np.clip(a, -.99, .99).astype('f4').tobytes(), check=True)
    print(f'{n:12}{len(a) / R:6.2f} s {p.stat().st_size // 1024:4} KB  rms {np.sqrt(np.mean(a[:int(.15 * R)] ** 2)):.3f}')
def shots(n, p, ts, d, rms, i0=1):
    a = rd(p)
    for i, t in enumerate(ts, i0):
        b = a[int((t - .06) * R):]; b = b[:int(.3 * R)]; s = int((t - .06) * R) + onset(b); out(f'{n}_{i}', fade(level(a[s:s + int(d * R)], rms), o=d * .55))
shots('rifle', F + 'AR-15/D_32P.wav', (.702, 5.646), .85, .47); shots('rifle', F + 'AR-15/D_24P.wav', (.547,), .85, .47, 3)
shots('pistol', F + 'Walther PPQ/X_31P.wav', (1.083, 5.241), .7, .40); shots('smg', F + 'Carl Gustav M45/G_31P.wav', (.308, 3.499, 6.726), .45, .34)
shots('shotgun', F + 'Nova/O_21P.wav', (.43,), 1.3, .6); shots('shotgun', F + 'Nova/O_17P.wav', (3.707,), 1.3, .6, 2); shots('sniper', F + 'Tikka/W_24P.wav', (.753, 5.375), 1.9, .6)
for i, k in enumerate((1, 5, 8), 1): a = rd(f'sil2/x/Silencers - {k}.wav'); s = onset(a, .3); out(f'sup_{i}', fade(level(a[s:s + int(.4 * R)], .2), o=.25))
def cut(n, p, a0, a1, rms, k=1, f=None, win=.15):
    a = rd(p)[int(a0 * R):int(a1 * R) if a1 else None]; a = a[onset(a, .06):]
    if k != 1: a = speed(a, k)
    if f: a = lp(a, f)
    out(n, fade(level(a, rms, win), o=min(.2, len(a) / R * .35)))
cut('magOut', 'rel1/f.wav', .1, .46, .13); cut('magIn', 'rel1/f.wav', .98, 1.19, .16); cut('bolt', 'rel1/f.wav', 1.17, None, .13); cut('pump', 'rel3/f.wav', 0, None, .16); cut('shell', 'rel2/f.wav', .04, .34, .1)
for i, k in enumerate(('L1', 'R1', 'L2', 'R2', 'L3', 'R3'), 1):
    p = f'st2/x/Fantozzi-footsteps/flac/Fantozzi-Stone{k}.flac'; cut(f'step_{i}', p, 0, None, .19); cut(f'stepIn_{i}', p, 0, None, .13, .92, 1500)
M = 'imp/x/qubodupImpact/qubodupImpact'
cut('hit_1', M + 'Meat01.flac', 0, None, .12); cut('hit_2', M + 'Meat02.flac', 0, None, .12); cut('punch_1', M + 'Meat02.flac', 0, None, .25, .8); cut('punch_2', M + 'Meat01.flac', 0, None, .25, .8)
for i, k in enumerate((2, 3, 4, 6), 1): cut(f'clang_{i}', f'brk/x/**/*metal_hit_0{k}.ogg' if not (S / f'brk/x/bfh1_metal_hit_0{k}.ogg').exists() else f'brk/x/bfh1_metal_hit_0{k}.ogg', 0, None, .16)
for i, k in enumerate((1, 3, 6), 1): cut(f'glass_{i}', f'brk/x/**/*glass_breaking_0{k}.ogg' if not (S / f'brk/x/bfh1_glass_breaking_0{k}.ogg').exists() else f'brk/x/bfh1_glass_breaking_0{k}.ogg', 0, None, .22)
for i, (a, b) in enumerate(((0, 1.3), (3.45, 5.05), (6.7, 9.1)), 1): cut(f'roar_{i}', 'troll/f.ogg', a, b, .5, .82, None, .8)
cut('roar_4', 'mroar/f.wav', 0, 3.6, .5, 1, None, .8)
def one(p): return next(str(x) for x in S.glob(p))
for i in (1, 2): cut(f'scream_{i}', one(f'cr1/x/**/scream_0{i}.ogg'), 0, None, .55, .72, None, .6)
cut('slam', 'exp/f.wav', 0, 1.6, .5, .85)
# təkrarlanan səslər: başlanğıc və son 0.2 s eynidir, oyun .1 → .1+L arasını fırladır (mp3 boşluğu eşidilmir)
def loop(n, a, L, rms, br='56k', ch=1, x=.8):
    N, X, e = int(L * R), int(x * R), int(.2 * R); w = np.linspace(0, 1, X); w = w[:, None] if ch > 1 else w
    c = a[:N].copy(); c[:X] = c[:X] * np.sqrt(w) + a[N:N + X] * np.sqrt(1 - w); c *= rms / np.sqrt(np.mean(c ** 2)); c = np.tanh(c * 1.05) if np.abs(c).max() > .95 else c
    out(n, np.concatenate([c[-e:], c, c[:e]]), br, ch)
r = rd('rain/x/2.ogg'); loop('rain', r[2 * R:], 14, .205); loop('rainIn', lp(r[2 * R:], 420), 14, .2, '40k')
h = rd('heli1/f.mp3'); loop('heli', h[int(.3 * R):], 3, .131, x=.5)
b = rd('bb1/f.ogg', 2); loop('boss', b, 57.6, .26, '96k', 2, .03)
