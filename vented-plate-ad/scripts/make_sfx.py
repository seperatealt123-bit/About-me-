"""Synthesise the cartoon sound effects named in scenes.json (no samples, no licences).

Writes public/audio/sfx/<name>.wav. Drop a file with the same name in to replace one.
"""
import wave
from pathlib import Path

import numpy as np

SR = 48000
OUT = Path(__file__).resolve().parent.parent / "public" / "audio" / "sfx"
rng = np.random.default_rng(1)


def t(sec):
    return np.arange(int(SR * sec)) / SR


def sweep(freq):
    return np.sin(2 * np.pi * np.cumsum(freq) / SR)


def band(x, lo, hi):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    spec *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(spec, len(x))


def mix(*layers):
    """layers: (offset seconds, samples)"""
    out = np.zeros(max(int(o * SR) + len(x) for o, x in layers))
    for o, x in layers:
        out[int(o * SR):int(o * SR) + len(x)] += x
    return out


def wind_whoosh():
    x = t(2.6)
    n = rng.standard_normal(len(x))
    low, high = band(n, 150, 500), band(n, 500, 2200)
    gust = np.exp(-((x - 0.45) / 0.28) ** 2) + 0.45 * np.exp(-((x - 1.6) / 0.5) ** 2)
    return low / low.std() * gust * 0.7 + high / high.std() * gust ** 2 * 0.6


def knock(f0, decay, noise=0.5):
    x = t(0.5)
    body = sweep(f0 * (1 + 0.6 * np.exp(-x * 60))) * np.exp(-x * decay)
    return body + 0.5 * sweep(np.full(len(x), f0 * 2.7)) * np.exp(-x * decay * 1.8) \
        + noise * band(rng.standard_normal(len(x)), 800, 5000) * np.exp(-x * 160)


def gavel_tap():
    return mix((0, knock(330, 28)), (0.24, 0.8 * knock(345, 30)))


def stamp_thud():
    x = t(0.9)
    boom = sweep(45 + 130 * np.exp(-x * 22)) * np.exp(-x * 6)
    slap = band(rng.standard_normal(len(x)), 300, 3500) * np.exp(-x * 45)
    return np.tanh(1.8 * (boom + 1.1 * slap))


def record_scratch():
    x = t(0.5)
    speed = np.abs(np.sin(2 * np.pi * 3.2 * x ** 0.85)) * np.exp(-x * 2.2)
    grit = np.interp(np.cumsum(speed) * 0.55, np.arange(SR), band(rng.standard_normal(SR), 400, 6000))
    tone = sweep(300 + 1500 * speed)
    return (grit / grit.std() * 0.5 + 0.35 * tone) * np.minimum(1, speed * 2.5) * np.minimum(1, (0.5 - x) * 30)


def price_pop():
    p = t(0.12)
    pop = sweep(300 + 900 * (p / 0.12) ** 1.5) * np.sin(np.pi * p / 0.12) ** 0.6
    d = t(1.1)

    def ding(f):
        return sum(a * np.sin(2 * np.pi * f * m * d) * np.exp(-d * k)
                   for m, a, k in ((1, 1, 5), (2.01, 0.4, 8), (3.02, 0.25, 13)))

    return mix((0, pop), (0.14, 0.5 * ding(1976)), (0.23, 0.6 * ding(2637)))


def crowd_cheer():
    """A small crowd: many wavering vowel voices over clapping."""
    x = t(2.4)
    swell = np.minimum(1, x / 0.25) * np.minimum(1, (2.4 - x) / 1.1)
    voices = np.zeros(len(x))
    for _ in range(34):
        f0 = rng.uniform(170, 480) * (1 + 0.18 * np.exp(-((x - rng.uniform(0.2, 0.9)) / 0.4) ** 2))
        phase = np.cumsum(f0 * (1 + 0.012 * np.sin(2 * np.pi * rng.uniform(4, 7) * x + rng.uniform(0, 6)))) / SR
        voices += rng.uniform(0.4, 1) * (2 * (phase % 1) - 1)
    voices = band(voices, 500, 1500) + 0.5 * band(voices, 2000, 3200)
    claps = np.zeros(len(x))
    clap = band(rng.standard_normal(1600), 900, 4200) * np.exp(-np.arange(1600) / 260)
    for _ in range(130):
        i = rng.integers(0, len(x) - 1600)
        claps[i:i + 1600] += clap * rng.uniform(0.3, 1)
    return (voices / voices.std() * 0.6 + claps / claps.std() * 0.8 + 0.25 * band(rng.standard_normal(len(x)), 600, 3000)) * swell


OUT.mkdir(parents=True, exist_ok=True)
for fn in (wind_whoosh, gavel_tap, stamp_thud, record_scratch, price_pop, crowd_cheer):
    a = fn()
    a = a / np.abs(a).max() * 0.8
    a[-480:] *= np.linspace(1, 0, 480)
    with wave.open(str(OUT / f"{fn.__name__}.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((a * 32767).astype("<i2").tobytes())
    print(f"{fn.__name__}.wav  {len(a) / SR:.2f}s")
