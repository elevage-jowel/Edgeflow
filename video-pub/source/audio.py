"""Musique et bruitages de la pub, entièrement synthétisés (aucun échantillon externe).

120 BPM en la mineur (Am, F, C, G), un battement = 15 images à 30 i/s.
Les repères (boom, whoosh, coups sur les prix, fondu final) sont lus dans
timeline.json, la même feuille de temps que le montage image.
Sortie : public/musique.wav, 44,1 kHz, stéréo, 16 bits.
"""
import json
import wave
import numpy as np

SR = 44100
T = json.load(open('timeline.json'))
FPS = T['fps']
DUR = T['total'] / FPS
N = int(DUR * SR)
BEAT = 60 / T['bpm']
rng = np.random.default_rng(7)

L = np.zeros(N)
R = np.zeros(N)


def sec(frame):
    return frame / FPS


def add(sig, t0, gain=1.0, pan=0.0):
    """Ajoute un signal mono (ou un couple stéréo) à t0 secondes."""
    i = int(t0 * SR)
    if i >= N:
        return
    if isinstance(sig, tuple):
        l, r = sig
    else:
        l = r = sig
    n = min(len(l), N - i)
    gl = gain * np.sqrt(0.5 * (1 - pan)) * np.sqrt(2)
    gr = gain * np.sqrt(0.5 * (1 + pan)) * np.sqrt(2)
    L[i:i + n] += l[:n] * gl
    R[i:i + n] += r[:n] * gr


def fft_filter(x, lo=None, hi=None, slope=0.15):
    """Filtre passe-bande doux par FFT (lo/hi en Hz)."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if hi:
        m *= 1 / (1 + (f / hi) ** (1 / slope * 0.5))
    if lo:
        m *= 1 / (1 + (lo / np.maximum(f, 1)) ** (1 / slope * 0.5))
    return np.fft.irfft(X * m, len(x))


def env(n, attack=0.002, decay=0.2):
    t = np.arange(n) / SR
    a = np.clip(t / attack, 0, 1)
    return a * np.exp(-t / decay)


def saw(freq, n, phase=0.0):
    t = np.arange(n) / SR
    return 2 * ((t * freq + phase) % 1) - 1


# ───────── Instruments ─────────
def kick(n=int(0.35 * SR), punch=1.0):
    t = np.arange(n) / SR
    f = 45 + 110 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t / 0.16)
    click = fft_filter(rng.standard_normal(n), lo=1500) * np.exp(-t / 0.004) * 0.3
    return np.tanh((s + click) * 1.8 * punch) * 0.9


def clap(n=int(0.25 * SR)):
    t = np.arange(n) / SR
    noise = fft_filter(rng.standard_normal(n), lo=900, hi=6000)
    e = np.zeros(n)
    for d in (0, 0.011, 0.022):
        k = int(d * SR)
        e[k:] += np.exp(-(t[: n - k]) / 0.012)
    e += 0.6 * np.exp(-t / 0.09)
    return noise * e * 0.5


def hat(n=int(0.06 * SR), open_=False):
    if open_:
        n = int(0.22 * SR)
    t = np.arange(n) / SR
    s = fft_filter(rng.standard_normal(n), lo=7000)
    return s * np.exp(-t / (0.07 if open_ else 0.014)) * 0.35


def bass_note(freq, n):
    s = saw(freq, n) * 0.6 + np.sin(2 * np.pi * freq * np.arange(n) / SR) * 0.8
    s = fft_filter(s, hi=420)
    e = env(n, 0.004, 0.18)
    return np.tanh(s * e * 1.5) * 0.55


def pluck(freq, n=int(0.3 * SR)):
    t = np.arange(n) / SR
    s = saw(freq, n) * 0.5 + saw(freq * 1.005, n) * 0.5
    s = fft_filter(s, hi=2600)
    return s * np.exp(-t / 0.11) * 0.16


def pad_chord(freqs, n):
    s = np.zeros(n)
    for fr in freqs:
        for det in (-0.006, 0.0, 0.007):
            s += saw(fr * (1 + det), n, phase=rng.random())
    s = fft_filter(s, hi=900)
    t = np.arange(n) / SR
    a = np.clip(t / 0.25, 0, 1) * np.clip((n / SR - t) / 0.25, 0, 1)
    return s * a * 0.035


def boom():
    n = int(2.0 * SR)
    t = np.arange(n) / SR
    f = 32 + 70 * np.exp(-t / 0.12)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.65)
    thump = fft_filter(rng.standard_normal(n), hi=260) * np.exp(-t / 0.08) * 2.5
    tail = fft_filter(rng.standard_normal(n), lo=200, hi=2500) * np.exp(-t / 0.5) * 0.08
    return np.tanh((s + thump) * 2.2) * 0.95 + tail


def whoosh(length=0.55):
    """Souffle filtré qui monte jusqu'à la coupe puis retombe vite, balayage gauche → droite."""
    n = int(length * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    low = fft_filter(noise, lo=200, hi=1200)
    high = fft_filter(noise, lo=1800, hi=9000)
    peak = 0.78
    x = t / length
    mix = np.clip(x / peak, 0, 1) ** 1.5
    e = np.where(x < peak, (x / peak) ** 2.2, np.exp(-(x - peak) * 18))
    s = (low * (1 - mix) + high * mix * 0.8) * e * 0.9
    pan = np.linspace(-0.8, 0.8, n)
    return s * np.sqrt(0.5 * (1 - pan)), s * np.sqrt(0.5 * (1 + pan))


def price_hit():
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    k = np.zeros(n)
    kk = kick(punch=1.3)
    k[: len(kk)] = kk
    c = np.zeros(n)
    cc = clap()
    c[: len(cc)] = cc
    bell = (np.sin(2 * np.pi * 1046.5 * t) + 0.6 * np.sin(2 * np.pi * 1568 * t) + 0.3 * np.sin(2 * np.pi * 2093 * t)) * np.exp(-t / 0.28) * 0.12
    return k * 0.8 + c * 0.9 + bell


# ───────── Arrangement ─────────
CHORDS = [  # Am, F, C, G : (basse, notes de l'accord)
    (110.00, [220.00, 261.63, 329.63]),
    (87.31, [174.61, 220.00, 261.63]),
    (130.81, [196.00, 261.63, 329.63]),
    (98.00, [196.00, 246.94, 293.66]),
]
s = T['sections']
start_groove = sec(s[1])          # la rythmique démarre avec Farmtrac
start_hats = sec(s[2])
end_groove = sec(s[7])            # fin : nappe seule
music_end = sec(T['fadeOut'][1])

bar = 4 * BEAT
nbars = int(np.ceil(DUR / bar))
kick_env = np.zeros(N)            # pour le « pompage » de la nappe

for b in range(nbars):
    t0 = b * bar
    root, notes = CHORDS[b % 4]
    add(pad_chord(notes, int(bar * SR) + int(0.25 * SR)), t0, 2.2 if t0 < start_groove or t0 >= end_groove else 1.0)
    for beat in range(4):
        tb = t0 + beat * BEAT
        if start_groove <= tb < end_groove:
            add(kick(), tb, 0.95)
            i = int(tb * SR)
            m = min(int(0.3 * SR), N - i)
            if m > 0:
                kick_env[i:i + m] = np.maximum(kick_env[i:i + m], np.exp(-np.arange(m) / SR / 0.12))
            if beat in (1, 3) and tb >= start_hats:
                add(clap(), tb, 0.6, pan=0.1)
        for half in range(2):
            th = tb + half * BEAT / 2
            if start_groove <= th < end_groove:
                add(bass_note(root * (2 if half else 1), int(BEAT / 2 * SR * 0.92)), th, 0.9)
            if start_hats <= th < end_groove:
                add(hat(open_=bool(half)), th, 0.55 if half else 0.35, pan=0.35 if half else -0.3)
        # arpège en doubles croches pendant les produits
        if sec(s[2]) <= tb < sec(s[5]):
            seq = notes + [notes[1] * 2]
            for q in range(4):
                tq = tb + q * BEAT / 4
                add(pluck(seq[(beat * 4 + q) % len(seq)] * 2), tq, 0.9, pan=(-0.4 if q % 2 else 0.4))
        # fin : quelques notes tenues
        if tb >= end_groove and beat == 0:
            add(pluck(notes[0] * 2, int(1.2 * SR)), tb, 1.2)

# pompage de la nappe et de l'arpège par la grosse caisse (léger)
duck = 1 - 0.35 * kick_env
L *= duck
R *= duck

# ───────── Bruitages ─────────
for fr in T['boom']:
    add(boom(), sec(fr) - 0.01, 1.0)
for fr in T['whoosh']:
    w = whoosh()
    add(w, sec(fr) - 0.55 * 0.78, 0.75)
for fr in T['prices']:
    add(price_hit(), sec(fr), 1.3)
for fr in T['args']:
    add(kick(punch=0.8), sec(fr), 0.5)
    add(hat(open_=True), sec(fr), 0.5)

# ───────── Mixage final ─────────
mix = np.stack([L, R], axis=1)
t = np.arange(N) / SR
fo0, fo1 = sec(T['fadeOut'][0]), music_end
fade = np.clip((fo1 - t) / (fo1 - fo0), 0, 1) ** 1.5
fade *= np.clip(t / 0.01, 0, 1)
mix *= fade[:, None]
mix = np.tanh(mix * 1.1)
mix /= np.max(np.abs(mix)) / 0.89  # crête à -1 dBFS environ
pcm = (mix * 32767).astype('<i2')
with wave.open('public/musique.wav', 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print('musique.wav', round(DUR, 2), 's')
