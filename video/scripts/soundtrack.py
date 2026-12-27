"""Original procedural soundtrack for the RuleBreaker commercial.

Every sound is synthesised here with numpy (no samples, no third-party audio).
Writes public/audio/soundtrack.raw.wav; package.json's `audio` script then
normalises it to about -14 LUFS / -1.5 dBTP with ffmpeg loudnorm.
Cue times follow src/config.ts (T) so hits land on the picture.
"""
import wave
from pathlib import Path

import numpy as np

SR = 48_000
DUR = 10.7
N = round(SR * DUR)
BEAT = 0.4  # 150 BPM
rng = np.random.default_rng(7)  # seeded: same file every run

L = np.zeros(N)
R = np.zeros(N)


def env(n, attack, decay):
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    return a * np.exp(-t / decay)


def place(sig, at, pan=0.0, gain=1.0):
    """Add a mono signal at time `at` (s), equal-power pan -1..1."""
    i = int(at * SR)
    if i >= N:
        return
    sig = sig[: N - i] * gain
    th = (pan + 1) * np.pi / 4
    L[i : i + len(sig)] += sig * np.cos(th)
    R[i : i + len(sig)] += sig * np.sin(th)


def tone(freq, dur, attack=0.004, decay=0.25, harmonics=((1, 1.0),)):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * freq * h * t) for h, a in harmonics)
    return s * env(n, attack, decay)


def marimba(freq, dur=0.6):
    return tone(freq, dur, 0.002, 0.18, ((1, 1.0), (4, 0.25), (10, 0.05)))


def pluck(freq, dur=0.5):
    return tone(freq, dur, 0.002, 0.12, ((1, 1.0), (2, 0.5), (3, 0.2)))


def click(dur=0.03, bright=0.6):
    n = int(dur * SR)
    s = rng.standard_normal(n)
    s = np.diff(s, prepend=0) * bright + s * (1 - bright)  # tilt toward highs
    return s * env(n, 0.0005, 0.006) * 0.5


def bubble(f0, f1, dur=0.12):
    n = int(dur * SR)
    f = np.linspace(f0, f1, n)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, dur / 3)


def swoosh(dur, up=True):
    n = int(dur * SR)
    s = rng.standard_normal(n)
    # crude moving-average low-pass whose width sweeps
    out = np.empty(n)
    widths = np.linspace(40, 6, n) if up else np.linspace(6, 40, n)
    c = np.cumsum(np.insert(s, 0, 0))
    for k in range(n):
        w = int(widths[k])
        lo = max(0, k - w)
        out[k] = (c[k + 1] - c[lo]) / (k + 1 - lo)
    shape = np.sin(np.linspace(0, np.pi, n)) ** 2
    return out * shape * 3


def clap():
    s = np.zeros(int(0.15 * SR))
    for off in (0, 0.008, 0.017):
        b = click(0.12, 0.8) * 1.4
        i = int(off * SR)
        s[i : i + len(b)] += b[: len(s) - i]
    return s


def bass(freq, dur):
    return tone(freq, dur, 0.01, dur * 0.6, ((1, 1.0), (2, 0.15)))


def bell(freq, dur=1.6):
    return tone(freq, dur, 0.002, 0.55, ((1, 1.0), (2.76, 0.4), (5.4, 0.15)))


# ---- score -----------------------------------------------------------------
A3, C4, D4, E4, G4, A4, C5, D5, E5, G5, A5 = (
    220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.26, 783.99, 880.0,
)

# steady pulse: soft clicks on every beat, pluck bass on the bar
for k in range(int(DUR / BEAT) + 1):
    t = k * BEAT
    if t > 10.0:
        break
    place(click(0.02, 0.4), t, pan=0.2 * (-1) ** k, gain=0.35)
    if k % 4 == 0 and t < 8.9:
        place(bass([A3, A3, C4 / 2 * 2, D4 / 2 * 2][k // 4 % 4] / 2, 0.8), t, gain=0.55)

# opening: hourglass fold, starburst spin, words join (0 - 2.1 s)
place(swoosh(0.25, up=True), 0.0, pan=0, gain=0.5)
for i, (t, f) in enumerate([(0.2, A4), (0.33, C5), (0.5, E5)]):
    place(marimba(f), t, pan=(-0.4, 0.4, 0)[i], gain=0.5)
place(swoosh(0.3, up=False), 1.2, pan=0, gain=0.45)  # words split
for i, t in enumerate(np.arange(1.3, 1.9, 0.1)):  # ticker digits
    place(click(0.015, 0.9), t, pan=-0.6 + 0.2 * i, gain=0.4)
place(swoosh(0.34, up=True), 1.6, pan=0.6, gain=0.5)  # white wipes

# ₹19,000 lands, blue blocks, pills pop, cursor click (1.9 - 4.1 s)
place(clap(), 2.0, gain=0.6)
for i, t in enumerate(np.arange(2.3, 2.8, 0.1)):
    place(bubble(300 + 60 * i, 900, 0.09), t, pan=(-0.5, 0.5)[i % 2], gain=0.35)
for i, (t, f) in enumerate([(2.76, C5), (2.86, D5), (2.96, E5), (3.06, G5)]):
    place(pluck(f), t, pan=-0.5 + i / 3, gain=0.45)
place(click(0.03, 0.9), 3.5, pan=0.3, gain=0.9)  # the click on the return pill
place(tone(E4, 0.5, 0.002, 0.2, ((1, 1), (1.5, 0.4))), 3.5, gain=0.4)  # the gap: a fifth that sours
place(tone(E4 * 1.06, 0.5, 0.002, 0.2), 3.52, gain=0.25)
place(swoosh(0.5, up=True), 3.6, gain=0.45)  # lift

# paper sky, cards swap, sums scramble (3.6 - 5.65 s)
place(swoosh(0.35, up=False), 4.45, pan=-0.5, gain=0.4)
for i, t in enumerate(np.arange(4.55, 4.8, 0.05)):
    place(click(0.012, 1.0), t, pan=0.4, gain=0.35)
for i, (t, f) in enumerate([(4.8, A4), (5.0, C5), (5.2, E5)]):
    place(marimba(f), t, gain=0.4)
place(swoosh(0.35, up=True), 5.3, gain=0.5)  # paper wipe

# coin (5.55 - 6.2 s)
place(bubble(200, 1200, 0.2), 5.6, gain=0.5)
place(bell(A5, 0.8), 5.75, gain=0.3)

# pattern rows and read / attack / fix (6.2 - 7.05 s)
for i, t in enumerate(np.arange(6.2, 7.0, 0.1)):
    place(click(0.02, 0.7), t, pan=(-0.6, 0.6)[i % 2], gain=0.4)
for t, f in [(6.6, C5), (6.8, E5), (7.0, G5)]:
    place(marimba(f), t, gain=0.5)

# strips, wall (6.9 - 7.55 s)
place(swoosh(0.15, up=True), 6.9, gain=0.4)
place(clap(), 7.35, gain=0.55)
place(bass(A3 / 2, 0.5), 7.35, gain=0.7)

# dashboard (7.5 - 8.75 s): counter ticks, card settles, headline
for i, t in enumerate(np.arange(7.6, 8.1, 0.04)):
    place(click(0.01, 1.0), t, pan=-0.3, gain=0.3)
place(swoosh(0.35, up=False), 7.85, gain=0.4)
for t, f in [(8.1, D5), (8.2, E5), (8.3, G5)]:
    place(pluck(f), t, gain=0.45)

# trail and wordmark (8.4 - 10.7 s)
for i in range(9):
    place(bubble(500 + 40 * i, 1100, 0.07), 8.73 + i * 0.05, pan=-0.8 + 0.2 * i, gain=0.3)
place(marimba(E5), 9.35, gain=0.6)  # two-note signature
place(marimba(A5), 9.55, gain=0.6)
place(bell(A4), 9.55, gain=0.35)

# ---- write -----------------------------------------------------------------
fade = int(0.25 * SR)
for ch in (L, R):
    ch[-fade:] *= np.linspace(1, 0, fade)
peak = max(np.abs(L).max(), np.abs(R).max())
stereo = np.stack([L, R], axis=1) / peak * 0.8
out = Path(__file__).resolve().parent.parent / "public" / "audio" / "soundtrack.raw.wav"
out.parent.mkdir(parents=True, exist_ok=True)
with wave.open(str(out), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((stereo * 32767).astype("<i2").tobytes())
assert abs(len(L) / SR - DUR) < 1e-6
print(f"wrote {out} ({len(L) / SR:.3f} s)")
