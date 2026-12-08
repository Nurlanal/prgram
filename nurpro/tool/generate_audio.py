#!/usr/bin/env python3
"""Generates Nurpro's bundled royalty-free music loops and sound effects.

Everything is synthesized from scratch (oscillators, noise, envelopes), so the
app owner holds all rights to the output. Requires numpy and ffmpeg.

    python3 tool/generate_audio.py            # writes assets/music/*.m4a, assets/sfx/*.m4a
"""
import os
import subprocess
import tempfile
import wave

import numpy as np

SR = 44100
ROOT = os.path.join(os.path.dirname(__file__), '..', 'assets')
rng = np.random.default_rng(7)


def note_freq(n):  # MIDI note -> Hz
    return 440.0 * 2 ** ((n - 69) / 12)


def env(n, a=0.01, d=0.1, s=0.6, r=0.2):
    t = np.arange(n) / SR
    total = n / SR
    e = np.ones(n) * s
    e[t < a] = t[t < a] / a
    m = (t >= a) & (t < a + d)
    e[m] = 1 - (1 - s) * (t[m] - a) / d
    rel = t > total - r
    e[rel] *= np.clip((total - t[rel]) / r, 0, 1)
    return e


def osc(freq, dur, kind='sine', detune=0.0):
    t = np.arange(int(dur * SR)) / SR
    ph = 2 * np.pi * freq * (1 + detune) * t
    if kind == 'sine':
        return np.sin(ph)
    if kind == 'saw':
        return 2 * ((freq * (1 + detune) * t) % 1) - 1
    if kind == 'square':
        return np.sign(np.sin(ph))
    if kind == 'tri':
        return 2 * np.abs(2 * ((freq * t) % 1) - 1) - 1
    raise ValueError(kind)


def kick(dur=0.35):
    t = np.arange(int(dur * SR)) / SR
    f = 50 + 90 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)


def snare(dur=0.25):
    n = int(dur * SR)
    t = np.arange(n) / SR
    return (rng.standard_normal(n) * 0.6 + np.sin(2 * np.pi * 190 * t) * 0.4) * np.exp(-t * 18)


def hat(dur=0.06):
    n = int(dur * SR)
    noise = rng.standard_normal(n)
    noise = np.diff(np.concatenate([[0], noise]))  # crude high-pass
    return noise * np.exp(-np.arange(n) / SR * 60) * 0.5


def place(buf, sig, at, gain=1.0):
    i = int(at * SR)
    j = min(len(buf), i + len(sig))
    if i < len(buf):
        buf[i:j] += sig[: j - i] * gain


def chord_tone(notes, dur, kind='saw', gain=0.15):
    s = sum(osc(note_freq(n), dur, kind, detune=d) for n in notes for d in (-0.003, 0.003))
    return s * env(len(s), a=0.05, d=0.3, s=0.7, r=0.3) * gain / len(notes)


def song(bpm, prog, scale_kind='saw', drums='four', lead=None, length=32.0, swing=0.0, pad=False):
    beat = 60 / bpm
    buf = np.zeros(int(length * SR))
    bar = beat * 4
    bars = int(length / bar)
    for b in range(bars):
        chord = prog[b % len(prog)]
        t0 = b * bar
        # Chords / pad
        place(buf, chord_tone([n + 12 for n in chord], bar if pad else beat * 2, scale_kind), t0)
        if not pad:
            place(buf, chord_tone([n + 12 for n in chord], beat * 2, scale_kind), t0 + beat * 2)
        # Bass
        for k in range(4 if drums != 'none' else 2):
            bn = chord[0] - 12 + (7 if k == 2 else 0)
            seg = osc(note_freq(bn), beat * 0.9, 'tri') * env(int(beat * 0.9 * SR), r=0.1) * 0.35
            place(buf, seg, t0 + k * beat * (4 / (4 if drums != 'none' else 2)))
        # Drums
        for k in range(4):
            tb = t0 + k * beat
            if drums in ('four', 'trap'):
                place(buf, kick(), tb, 0.9)
            elif drums == 'half' and k in (0, 2):
                place(buf, kick(), tb, 0.9)
            if drums != 'none' and k in (1, 3):
                place(buf, snare(), tb, 0.45)
            if drums != 'none':
                place(buf, hat(), tb + beat / 2 + swing * beat, 0.35)
                if drums == 'trap':
                    place(buf, hat(), tb + beat / 4, 0.2)
                    place(buf, hat(), tb + 3 * beat / 4, 0.2)
        # Lead melody
        if lead:
            for k, n in enumerate(lead[b % len(lead)]):
                if n is None:
                    continue
                d = beat / 2
                s = osc(note_freq(n + 24), d, 'square') * env(int(d * SR), a=0.005, d=0.08, s=0.4, r=0.05) * 0.07
                place(buf, s, t0 + k * d)
    # Gentle fades + normalize
    fade = int(SR * 0.8)
    buf[:fade] *= np.linspace(0, 1, fade)
    buf[-fade:] *= np.linspace(1, 0, fade)
    return buf / (np.max(np.abs(buf)) + 1e-9) * 0.85


def write(path, sig):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        tmp = f.name
    data = (np.clip(sig, -1, 1) * 32767).astype(np.int16)
    with wave.open(tmp, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', tmp, '-ac', '2', '-c:a', 'aac', '-b:a', '96k', path], check=True)
    os.remove(tmp)


C, D, E, F, G, A, B = 48, 50, 52, 53, 55, 57, 59
MAJ = lambda r: [r, r + 4, r + 7]
MIN = lambda r: [r, r + 3, r + 7]

MUSIC = {
    'sunny_steps': dict(bpm=120, prog=[MAJ(C), MAJ(G), MIN(A), MAJ(F)], drums='four',
                        lead=[[72 - 24, 74 - 24, 76 - 24, None, 76 - 24, 74 - 24, 72 - 24, None]]),
    'pocket_party': dict(bpm=128, prog=[MIN(A), MAJ(F), MAJ(C), MAJ(G)], drums='four', scale_kind='square',
                         lead=[[69 - 24, None, 72 - 24, None, 76 - 24, 74 - 24, None, 72 - 24]]),
    'caspian_breeze': dict(bpm=90, prog=[MAJ(F), MIN(A), MIN(D), MAJ(C)], drums='half', scale_kind='sine', pad=True, swing=0.08),
    'night_drive': dict(bpm=140, prog=[MIN(E + 12 - 12), MAJ(C), MAJ(G), MAJ(D)], drums='trap'),
    'neon_pulse': dict(bpm=150, prog=[MIN(A), MIN(A), MAJ(F), MAJ(G)], drums='trap', scale_kind='square',
                       lead=[[69 - 24, 69 - 24, 72 - 24, 69 - 24, 76 - 24, 69 - 24, 74 - 24, 72 - 24]]),
    'rising_tower': dict(bpm=80, prog=[MIN(D), MAJ(A - 12), MAJ(F), MAJ(C)], drums='half', scale_kind='saw', pad=True),
    'rainy_desk': dict(bpm=85, prog=[[F, A, C + 12, E + 12], [E, G, B, D + 12], [D, F, A, C + 12], [C, E, G, B]],
                       drums='half', scale_kind='sine', swing=0.12, pad=True),
    'old_town_love': dict(bpm=72, prog=[MAJ(G), MIN(E), MAJ(C), MAJ(D)], drums='none', scale_kind='tri', pad=True,
                          lead=[[67 - 24, None, 71 - 24, None, 74 - 24, None, 71 - 24, None]]),
}


def sfx():
    out = {}
    t1 = np.arange(int(SR * 1.0)) / SR
    noise = rng.standard_normal(len(t1))
    # Whoosh: band-limited noise with a moving envelope
    sweep = np.convolve(noise, np.ones(40) / 40, mode='same')
    out['whoosh'] = sweep * np.sin(np.pi * t1) ** 2 * 2
    out['swoosh_up'] = np.convolve(noise, np.ones(12) / 12, mode='same') * np.sin(np.pi * t1) ** 3 * 2 * np.linspace(0.3, 1, len(t1))
    tp = np.arange(int(SR * 0.3)) / SR
    out['pop'] = np.sin(2 * np.pi * np.cumsum(400 + 900 * np.exp(-tp * 40)) / SR) * np.exp(-tp * 25)
    tb = np.arange(int(SR * 0.8)) / SR
    out['boing'] = np.sin(2 * np.pi * np.cumsum(220 + 120 * np.sin(2 * np.pi * 12 * tb) * np.exp(-tb * 3)) / SR) * np.exp(-tb * 4)
    td = np.arange(int(SR * 1.5)) / SR
    out['ding'] = (np.sin(2 * np.pi * 1318 * td) + 0.5 * np.sin(2 * np.pi * 2637 * td)) * np.exp(-td * 3)
    tc = np.arange(int(SR * 0.2)) / SR
    out['click'] = rng.standard_normal(len(tc)) * np.exp(-tc * 200)
    tn = np.arange(int(SR * 0.8)) / SR
    out['notify'] = np.where(tn < 0.15, np.sin(2 * np.pi * 880 * tn), np.sin(2 * np.pi * 1320 * tn)) * np.exp(-((tn % 0.15) * 10)) * np.exp(-tn * 2)
    tbo = np.arange(int(SR * 2)) / SR
    out['boom'] = (kick(2.0) * 1.2 + np.convolve(rng.standard_normal(len(tbo)), np.ones(200) / 200, 'same') * 6 * np.exp(-tbo * 2))
    out['bass_hit'] = np.sin(2 * np.pi * np.cumsum(40 + 60 * np.exp(-t1 * 8)) / SR) * np.exp(-t1 * 3)
    ts = np.arange(int(SR * 0.4)) / SR
    sh = rng.standard_normal(len(ts)) * (np.exp(-ts * 60) + 0.6 * np.exp(-np.abs(ts - 0.12) * 80))
    out['shutter'] = sh
    hb = np.zeros(int(SR * 2))
    for st in (0.0, 0.25, 1.0, 1.25):
        place(hb, kick(0.3) * 0.9, st)
    out['heartbeat'] = hb
    tcr = np.arange(int(SR * 3)) / SR
    crowd = np.convolve(rng.standard_normal(len(tcr)), np.ones(30) / 30, 'same')
    claps = np.zeros(len(tcr))
    for _ in range(140):
        place(claps, snare(0.05) * 0.4, rng.uniform(0, 2.8))
    out['crowd'] = (crowd * 3 + claps) * np.minimum(1, np.minimum(tcr * 3, (3 - tcr) * 2))
    return out


if __name__ == '__main__':
    for name, cfg in MUSIC.items():
        write(os.path.join(ROOT, 'music', f'{name}.m4a'), song(**cfg))
        print('music', name)
    for name, sig in sfx().items():
        sig = sig / (np.max(np.abs(sig)) + 1e-9) * 0.9
        write(os.path.join(ROOT, 'sfx', f'{name}.m4a'), sig)
        print('sfx', name)
