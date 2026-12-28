import numpy as np, subprocess, sys
from scipy.signal import butter, sosfilt
# skeyt təkərlərinin səsi: 2 saniyəlik dövrə – alçaq uğultu, asfalt xışıltısı, seyrək taqqıltı
sr = 44100; n = sr * 2; r = np.random.default_rng(5); w = r.standard_normal(n * 2)
f = lambda a, b, x: sosfilt(butter(2, [a, b], 'band', fs=sr, output='sos'), x)
t = np.arange(n * 2) / sr; x = f(70, 260, w) * 1.6 + f(700, 2600, w) * .35 * (1 + .25 * np.sin(2 * np.pi * 9 * t)); x /= np.abs(x).max()
for a in np.arange(.11, 4, .5):
    for d, g in ((0, .5), (.055, .35)):
        i = int((a + d) * sr); k = np.arange(1500); x[i:i + 1500] += g * np.exp(-k / 170) * (np.sin(2 * np.pi * 210 * k / sr) + .5 * r.standard_normal(1500))
c = 4000; y = x[c:c + n].copy(); u = np.linspace(0, 1, c); y[-c:] = y[-c:] * np.sqrt(1 - u) + x[:c] * np.sqrt(u)  # tikişsiz dövrə
y = np.tanh(y * 1.2) * .7; p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', sys.argv[1]], stdin=subprocess.PIPE); p.communicate(y.astype('f4').tobytes())
