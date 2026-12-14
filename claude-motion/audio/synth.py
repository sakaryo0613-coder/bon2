#!/usr/bin/env python3
"""
Soundtrack synthesizer for the 60-second Claude motion film.

Everything you hear is generated here from raw math: oscillators (PolyBLEP saws,
FM bells, supersaws), envelopes, biquad filters, a convolution reverb with a
synthetic impulse response, ping-pong delay, sidechain pumping and a soft-clip
master. No samples, no plugins.

Outputs
  public/music.wav       48 kHz / 16-bit stereo, exactly 60.000 s
  src/data/audio.json    the score (every hit / note with its timestamp) and a
                         per-frame (60 fps) spectrum + envelope analysis so the
                         visuals can lock to the music frame-accurately.

Song form (128 BPM, 4/4, 1 bar = 1.875 s, 32 bars = 60 s exactly)
  bars  0- 3  intro      pad + one bell ping per beat
  bars  4- 7  build      kick, sustained bass, 8th plucks, hats
  bars  8-15  groove     full drums, rolling bass, 16th arps (data blips 12-15)
  bars 16-19  breakdown  no drums, hook foreshadowed on e-piano, riser + roll
  bars 20-27  drop       supersaw hook, everything on
  bars 28-31  outro      final hit, resolving pad, bell motif, fade
"""
import json
import os

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 48000
BPM = 128
BEAT = 60.0 / BPM          # 0.46875 s
BAR = BEAT * 4             # 1.875 s
STEP = BEAT / 4            # 16th note
DUR = 60.0
N = int(SR * DUR)
FPS = 60
NFRAMES = int(DUR * FPS)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
rng = np.random.default_rng(20261110)


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------
def mtof(m):
    return 440.0 * 2.0 ** ((m - 69) / 12.0)


def T(bar, step=0.0):
    """time in seconds of a bar + 16th-step position"""
    return bar * BAR + step * STEP


def tt(n):
    return np.arange(n) / SR


def pan_gains(pan):
    a = (pan + 1) * np.pi / 4
    return np.cos(a) * np.sqrt(2), np.sin(a) * np.sqrt(2)


def to_stereo(x, pan=0.0):
    if x.ndim == 2:
        return x
    l, r = pan_gains(pan)
    return np.stack([x * l, x * r])


def add(buf, sig, t0, gain=1.0, pan=0.0):
    sig = to_stereo(sig, pan)
    i0 = int(round(t0 * SR))
    if i0 < 0:
        sig = sig[:, -i0:]
        i0 = 0
    if i0 >= buf.shape[1]:
        return
    end = min(buf.shape[1], i0 + sig.shape[1])
    buf[:, i0:end] += gain * sig[:, : end - i0]


def fade_tail(x, ms=8):
    n = min(x.shape[-1], int(SR * ms / 1000))
    if n > 0:
        x[..., -n:] *= np.linspace(1, 0, n)
    return x


# --------------------------------------------------------------------------
# oscillators
# --------------------------------------------------------------------------
def saw(freq, n, phase0=0.0):
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,))
    ph = (phase0 + np.cumsum(f) / SR) % 1.0
    dt = f / SR
    y = 2.0 * ph - 1.0
    m = ph < dt
    x = ph[m] / dt[m]
    y[m] -= x + x - x * x - 1.0
    m = ph > 1.0 - dt
    x = (ph[m] - 1.0) / dt[m]
    y[m] -= x * x + x + x + 1.0
    return y


def square(freq, n, phase0=0.0):
    return 0.5 * (saw(freq, n, phase0) - saw(freq, n, phase0 + 0.5))


def sine(freq, n, phase0=0.0):
    f = np.broadcast_to(np.asarray(freq, dtype=float), (n,))
    return np.sin(2 * np.pi * (phase0 + np.cumsum(f) / SR))


def noise(n, ch=1):
    if ch == 1:
        return rng.standard_normal(n)
    return rng.standard_normal((ch, n))


# --------------------------------------------------------------------------
# filters
# --------------------------------------------------------------------------
def sos(kind, fc, order=2):
    if kind == "band":
        return signal.butter(order, fc, btype="bandpass", fs=SR, output="sos")
    return signal.butter(order, fc, btype=kind, fs=SR, output="sos")


def filt(x, kind, fc, order=2):
    return signal.sosfilt(sos(kind, fc, order), x, axis=-1)


def rbj_lp(fc, q):
    fc = min(max(fc, 20.0), SR * 0.45)
    w0 = 2 * np.pi * fc / SR
    cw, sw = np.cos(w0), np.sin(w0)
    alpha = sw / (2 * q)
    b = np.array([(1 - cw) / 2, 1 - cw, (1 - cw) / 2])
    a = np.array([1 + alpha, -2 * cw, 1 - alpha])
    return b / a[0], a / a[0]


def lp_sweep(x, cutoff, q=0.8, block=128):
    """time-varying resonant lowpass; cutoff is an array (one value per sample)"""
    x = np.atleast_2d(x)
    y = np.empty_like(x)
    zi = np.zeros((x.shape[0], 2))
    for i in range(0, x.shape[1], block):
        b, a = rbj_lp(cutoff[i], q)
        y[:, i : i + block], zi = signal.lfilter(b, a, x[:, i : i + block], axis=-1, zi=zi)
    return y


def automation(points, n=N):
    """piecewise exponential automation from [(time, value), ...]"""
    ts = np.array([p[0] for p in points])
    vs = np.log(np.array([p[1] for p in points], dtype=float))
    return np.exp(np.interp(tt(n), ts, vs))


# --------------------------------------------------------------------------
# instruments
# --------------------------------------------------------------------------
def kick():
    n = int(0.55 * SR)
    t = tt(n)
    f = 44 + 140 * np.exp(-t / 0.026) + 36 * np.exp(-t / 0.11)
    body = sine(f, n) * np.exp(-t / 0.36) * (1 - np.exp(-t / 0.0012))
    click = filt(noise(n), "high", 2500) * np.exp(-t / 0.0035) * 0.4
    y = np.tanh(2.0 * (body + click)) / np.tanh(2.0)
    return fade_tail(y, 30)


def clap():
    n = int(0.6 * SR)
    t = tt(n)
    nz = filt(noise(n), "band", [850, 3200])
    env = np.zeros(n)
    for off in (0.0, 0.010, 0.021):
        env += (t >= off) * np.exp(-np.clip(t - off, 0, None) / 0.006)
    env += (t >= 0.031) * np.exp(-np.clip(t - 0.031, 0, None) / 0.14) * 1.2
    body = sine(185, n) * np.exp(-t / 0.045) * 0.5
    return fade_tail(nz * env * 0.6 + body, 20)


def snare(bright=1.0):
    n = int(0.3 * SR)
    t = tt(n)
    nz = filt(noise(n), "band", [900, 7500 * bright]) * np.exp(-t / 0.09)
    body = sine(200 * np.exp(-t / 0.2), n) * np.exp(-t / 0.05)
    return fade_tail(0.8 * nz + 0.6 * body, 15)


_METAL = [205.3, 304.4, 369.6, 522.7, 540.0, 800.0]


def hat(decay=0.045):
    n = int((decay * 6 + 0.02) * SR)
    t = tt(n)
    metal = sum(square(f * 1.47, n, rng.random()) for f in _METAL)
    x = 0.55 * metal / 6 + 0.6 * noise(n)
    x = filt(x, "high", 7200, 4)
    return fade_tail(x * np.exp(-t / decay), 5)


def crash(dur=2.4):
    n = int(dur * SR)
    t = tt(n)
    metal = np.stack([sum(square(f * k, n, rng.random()) for f in _METAL) / 6 for k in (2.1, 2.27)])
    x = 0.4 * metal + noise(n, 2)
    x = filt(x, "high", 3800, 2)
    x = filt(x, "low", 13000, 2)
    env = np.exp(-t / 0.55) * 0.75 + np.exp(-t / 0.07) * 0.5
    return fade_tail(x * env, 200)


def impact():
    n = int(3.2 * SR)
    t = tt(n)
    f = 30 + 55 * np.exp(-t / 0.18)
    boom = sine(f, n) * np.exp(-t / 1.1) * (1 - np.exp(-t / 0.002))
    nz = filt(noise(n), "low", 380, 2) * np.exp(-t / 0.35) * 0.9
    y = np.tanh(1.6 * (boom + nz))
    return fade_tail(y, 400)


def riser(dur, f0=300, f1=11000, tone=True):
    n = int(dur * SR)
    t = tt(n)
    p = t / dur
    nz = noise(n, 2)
    cut = f0 * (f1 / f0) ** p
    x = lp_sweep(nz, cut, q=2.5) * (p ** 2.2)[None]
    x -= filt(x, "low", 180, 2)
    if tone:
        pitch = mtof(45) * 2 ** (3.0 * p ** 1.6)
        s = (saw(pitch, n) + saw(pitch * 1.012, n, 0.3)) * 0.5
        s = filt(s, "low", 3500, 2) * (p ** 2.6) * 0.35
        x += to_stereo(s)
    return fade_tail(x, 5)


def fm_bell(freq, dur, ratio=3.0, index=2.2, decay=1.1):
    n = int(dur * SR)
    t = tt(n)
    I = index * np.exp(-t / 0.22) + 0.25
    y = np.sin(2 * np.pi * freq * t + I * np.sin(2 * np.pi * freq * ratio * t))
    y += 0.22 * np.sin(2 * np.pi * freq * 2.0 * t) * np.exp(-t / (decay * 0.35))
    env = (1 - np.exp(-t / 0.0015)) * np.exp(-t / decay)
    return fade_tail(y * env, 40)


def epiano(freq, dur):
    n = int((dur + 1.2) * SR)
    t = tt(n)
    I = 1.3 * np.exp(-t / 0.35) + 0.15
    body = np.sin(2 * np.pi * freq * t + I * np.sin(2 * np.pi * freq * t))
    tine = np.sin(2 * np.pi * freq * t + 0.9 * np.exp(-t / 0.015) * np.sin(2 * np.pi * freq * 14 * t))
    y = body + 0.35 * tine * np.exp(-t / 0.05)
    gate = np.where(t < dur, 1.0, np.exp(-(t - dur) / 0.25))
    env = (1 - np.exp(-t / 0.002)) * np.exp(-t / 1.6) * gate
    trem = 1 + 0.12 * np.sin(2 * np.pi * 4.5 * t)
    l = y * env * trem
    r = y * env * (2 - trem)
    return fade_tail(np.stack([l, r]), 50)


def pluck(freq, dur=0.32, decay=0.16, bright=5500):
    n = int(dur * SR)
    t = tt(n)
    x = 0.6 * saw(freq, n, rng.random()) + 0.4 * saw(freq * 1.007, n, rng.random())
    b = filt(x, "low", bright, 2)
    d = filt(x, "low", 650, 2)
    y = d + (b - d) * np.exp(-t / 0.045)
    env = (1 - np.exp(-t / 0.001)) * np.exp(-t / decay)
    return fade_tail(y * env, 15)


def supersaw(freq, n, voices=7, detune=0.22, width=0.85):
    offs = np.linspace(-1, 1, voices) * detune
    out = np.zeros((2, n))
    for o in offs:
        s = saw(freq * 2 ** (o / 12), n, rng.random())
        g = 1.0 if o == 0 else 0.75
        p = (o / detune) * width
        l, r = pan_gains(p)
        out[0] += s * l * g
        out[1] += s * r * g
    return out / voices * 1.6


def lead_note(freq, dur):
    rel = 0.18
    n = int((dur + rel) * SR)
    t = tt(n)
    vib = 1 + 0.0045 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - 0.18) / 0.25, 0, 1)
    f = freq * vib
    x = supersaw(f, n, voices=7, detune=0.18)
    x += to_stereo(square(f / 2, n) * 0.25)
    x = filt(x, "low", 5200, 2)
    gate = np.where(t < dur, 1.0, np.exp(-(t - dur) / (rel / 4)))
    env = (1 - np.exp(-t / 0.006)) * (0.82 + 0.18 * np.exp(-t / 0.12)) * gate
    return fade_tail(x * env, 10)


def bass_note(freq, dur, bright=1.0):
    n = int((dur + 0.03) * SR)
    t = tt(n)
    x = 0.65 * saw(freq, n) + 0.45 * square(freq, n)
    b = filt(x, "low", 1300 * bright, 2)
    d = filt(x, "low", 230, 2)
    y = d + (b - d) * np.exp(-t / 0.035)
    gate = np.where(t < dur, 1.0, np.exp(-(t - dur) / 0.006))
    env = (1 - np.exp(-t / 0.0015)) * gate * (0.85 + 0.15 * np.exp(-t / 0.05))
    sub = sine(freq, n) * env * 0.85
    return fade_tail(y * env * 0.75 + sub, 4)


def sub_note(freq, dur):
    n = int((dur + 0.05) * SR)
    t = tt(n)
    x = sine(freq, n) + 0.25 * filt(saw(freq, n), "low", 420, 2)
    gate = np.where(t < dur, 1.0, np.exp(-(t - dur) / 0.01))
    env = (1 - np.exp(-t / 0.01)) * gate
    return fade_tail(x * env, 20)


def blip(freq):
    n = int(0.09 * SR)
    t = tt(n)
    y = np.sign(np.sin(2 * np.pi * freq * t)) * 0.5 + np.sin(2 * np.pi * freq * 2 * t) * 0.5
    y = filt(y, "low", 6000, 2)
    return fade_tail(y * np.exp(-t / 0.025), 5)


# --------------------------------------------------------------------------
# harmony + melody
# --------------------------------------------------------------------------
CHORDS = {
    "Am9": dict(bass=33, pad=[57, 60, 64, 67, 71], arp=[69, 72, 76, 79]),
    "Fmaj9": dict(bass=29, pad=[53, 57, 60, 64, 67], arp=[65, 69, 72, 76]),
    "Cadd9": dict(bass=36, pad=[55, 60, 64, 67, 74], arp=[67, 72, 76, 79]),
    "G6": dict(bass=31, pad=[55, 59, 62, 64, 71], arp=[67, 71, 74, 79]),
}
PROG = ["Am9", "Fmaj9", "Cadd9", "G6"]


def chord_of(bar):
    if bar >= 28:
        return "Am9"
    return PROG[bar % 4]


# hook: (step, length in 16ths, midi) for each bar of an 8-bar phrase
HOOK = [
    [(0, 2, 69), (2, 2, 72), (4, 6, 76), (10, 2, 74), (12, 4, 72)],
    [(0, 2, 72), (2, 2, 69), (4, 6, 72), (10, 2, 77), (12, 4, 76)],
    [(0, 6, 79), (6, 2, 76), (8, 4, 74), (12, 4, 72)],
    [(0, 6, 74), (6, 2, 76), (8, 4, 74), (12, 4, 71)],
]
HOOK = HOOK + HOOK[:3] + [[(0, 2, 71), (2, 2, 74), (4, 6, 79), (10, 6, 81)]]

SECTIONS = [
    ("intro", 0, 4),
    ("build", 4, 8),
    ("code", 8, 12),
    ("data", 12, 16),
    ("breakdown", 16, 20),
    ("create", 20, 24),
    ("montage", 24, 28),
    ("outro", 28, 32),
]


# --------------------------------------------------------------------------
# arrangement
# --------------------------------------------------------------------------
def build_song():
    names = ["kick", "clap", "hats", "perc", "bass", "pad", "arp", "lead", "bell", "fx"]
    B = {k: np.zeros((2, N + SR * 4)) for k in names}
    ev = {k: [] for k in ["kick", "clap", "hat", "openhat", "snare", "crash", "impact",
                          "bell", "arp", "lead", "bass", "blip", "riser", "chord"]}

    K, CL = kick(), clap()

    def put_kick(t, g=1.0):
        add(B["kick"], K, t, 0.95 * g)
        ev["kick"].append(t)

    def put_clap(t):
        add(B["clap"], CL, t, 0.5)
        ev["clap"].append(t)

    def put_hat(t, g=1.0, pan=0.15):
        add(B["hats"], hat(0.04), t, 0.2 * g, pan)
        ev["hat"].append(t)

    def put_open(t, g=1.0):
        add(B["hats"], hat(0.22), t, 0.13 * g, -0.1)
        ev["openhat"].append(t)

    def put_snare(t, g=1.0, bright=1.0):
        add(B["perc"], snare(bright), t, 0.42 * g, 0.0)
        ev["snare"].append([round(t, 4), round(g, 3)])

    def put_crash(t, g=1.0):
        add(B["fx"], crash(), t, 0.28 * g)
        ev["crash"].append(t)

    def put_impact(t, g=1.0):
        add(B["fx"], impact(), t, 0.75 * g)
        ev["impact"].append(t)

    def put_riser(t0, t1, g=1.0, tone=True):
        add(B["fx"], riser(t1 - t0, tone=tone), t0, 0.3 * g)
        ev["riser"].append([t0, t1])

    # ---- chords / pad (continuous, filtered later) -----------------------
    for bar in range(32):
        name = chord_of(bar)
        ev["chord"].append([T(bar), name])
        ch = CHORDS[name]
        if bar >= 28:
            if bar != 28:
                continue
            dur, rel = 4 * BAR - 0.6, 0.6
        else:
            dur, rel = BAR, 0.35
        n = int((dur + rel) * SR)
        t = tt(n)
        env = np.clip(t / 0.08, 0, 1) * np.where(t < dur, 1.0, np.exp(-(t - dur) / (rel / 3)))
        chord = sum(supersaw(mtof(m), n, voices=5, detune=0.14) for m in ch["pad"])
        chord += to_stereo(sum(sine(mtof(m - 12), n) for m in ch["pad"][:2]) * 0.4)
        add(B["pad"], fade_tail(chord * env, 30), T(bar), 0.11)

    # ---- intro: one bell per beat ---------------------------------------
    for bar in range(0, 4):
        tones = CHORDS[chord_of(bar)]["arp"]
        for beat in range(4):
            m = tones[beat] + (12 if bar == 3 and beat >= 2 else 0)
            tb = T(bar, beat * 4)
            add(B["bell"], fm_bell(mtof(m), 2.2), tb, 0.2, pan=[-0.35, 0.35, -0.15, 0.15][beat])
            ev["bell"].append([round(tb, 4), m])
    put_riser(T(3), T(4), 0.55, tone=False)

    # ---- build (bars 4-7) -----------------------------------------------
    for bar in range(4, 8):
        for beat in range(4):
            put_kick(T(bar, beat * 4), 0.9)
        ch = CHORDS[chord_of(bar)]
        add(B["bass"], sub_note(mtof(ch["bass"] + 12), BAR - 0.02), T(bar), 0.42)
        ev["bass"].append([T(bar), ch["bass"] + 12, BAR])
        for s in range(0, 16, 2):
            m = (ch["arp"] + [ch["arp"][0] + 12])[[0, 1, 2, 3, 4, 3, 2, 1][s // 2]]
            add(B["arp"], pluck(mtof(m), 0.3, 0.14), T(bar, s), 0.13, pan=-0.25 if (s // 2) % 2 else 0.25)
            ev["arp"].append([round(T(bar, s), 4), m])
        if bar >= 6:
            for beat in range(4):
                put_hat(T(bar, beat * 4 + 2))
    for s in range(8, 16):  # fill into the groove
        put_snare(T(7, s), 0.35 + 0.65 * (s - 8) / 7)
    put_riser(T(6), T(8), 0.7)

    # ---- groove + drop rhythm section (bars 8-15, 20-27) ------------------
    def rhythm(bar, drop):
        for beat in range(4):
            put_kick(T(bar, beat * 4))
            if beat in (1, 3):
                put_clap(T(bar, beat * 4))
            if drop or bar >= 12:
                put_open(T(bar, beat * 4 + 2), 0.9 if drop else 0.6)
            else:
                put_hat(T(bar, beat * 4 + 2))
            for s in (1, 3):
                if drop or bar >= 10:
                    add(B["hats"], hat(0.025), T(bar, beat * 4 + s), 0.08, -0.35)
        ch = CHORDS[chord_of(bar)]
        for beat in range(4):
            for s in (1, 2, 3):
                m = ch["bass"] + 12 + (12 if (drop and s == 3 and beat % 2 == 1) else 0)
                add(B["bass"], bass_note(mtof(m), STEP * 0.8, 1.6 if drop else 1.0),
                    T(bar, beat * 4 + s), 0.36)
                ev["bass"].append([round(T(bar, beat * 4 + s), 4), m, STEP * 0.8])
        tones = ch["arp"] + [ch["arp"][0] + 12, ch["arp"][1] + 12]
        pat = [0, 2, 1, 3, 2, 4, 3, 5, 4, 2, 3, 1, 2, 0, 1, 3]
        for s in range(16):
            m = tones[pat[s]]
            add(B["arp"], pluck(mtof(m), 0.26, 0.11, 6500 if drop else 5000), T(bar, s),
                0.085 if drop else 0.11, pan=-0.3 if s % 2 else 0.3)
            ev["arp"].append([round(T(bar, s), 4), m])

    for bar in range(8, 16):
        rhythm(bar, drop=False)
    put_crash(T(8))
    put_impact(T(8), 0.5)
    put_crash(T(12), 0.7)

    # data blips on bars 12-15 (computer chatter that drives the counters)
    blip_steps = [0, 3, 6, 7, 10, 13, 14]
    blip_notes = [93, 88, 91, 96, 86, 93, 98]
    for bar in range(12, 16):
        for k, s in enumerate(blip_steps):
            m = blip_notes[(k + bar) % len(blip_notes)]
            add(B["perc"], blip(mtof(m)), T(bar, s), 0.05, pan=0.5 if k % 2 else -0.5)
            ev["blip"].append([round(T(bar, s), 4), m])

    # ---- breakdown (bars 16-19) -------------------------------------------
    put_crash(T(16), 0.8)
    put_impact(T(16), 0.35)
    for bar in range(16, 20):
        ch = CHORDS[chord_of(bar)]
        add(B["bass"], sub_note(mtof(ch["bass"] + 12), BAR - 0.02), T(bar), 0.35)
        ev["bass"].append([T(bar), ch["bass"] + 12, BAR])
        for (s, ln, m) in HOOK[bar - 16]:
            if bar == 19 and s >= 12:
                continue  # leave the last beat empty before the drop
            d = ln * STEP
            add(B["bell"], epiano(mtof(m), d), T(bar, s), 0.2)
            ev["bell"].append([round(T(bar, s), 4), m])
    # snare roll: 8ths, then 16ths, then 32nds, silence on the very last beat
    roll = [T(18, s) for s in range(0, 16, 2)]
    roll += [T(19, s) for s in range(0, 8)]
    roll += [T(19, 8 + s / 2) for s in range(8)]
    for i, t in enumerate(roll):
        put_snare(t, 0.25 + 0.75 * i / (len(roll) - 1), 0.8 + 0.6 * i / len(roll))
    put_riser(T(18), T(19, 12), 1.0)
    rc = crash(2.0)[:, ::-1].copy()  # reverse cymbal into the drop
    rc *= np.linspace(0, 1, rc.shape[1]) ** 2
    add(B["fx"], rc[:, -int(BEAT * 2 * SR):], T(19, 8), 0.4)

    # ---- drop (bars 20-27) -------------------------------------------------
    put_impact(T(20))
    put_crash(T(20))
    put_crash(T(24), 0.8)
    for bar in range(20, 28):
        rhythm(bar, drop=True)
        for (s, ln, m) in HOOK[bar - 20]:
            d = ln * STEP
            add(B["lead"], lead_note(mtof(m), d * 0.95), T(bar, s), 0.24)
            ev["lead"].append([round(T(bar, s), 4), m, round(d, 4)])
    for s in range(8, 16):
        put_snare(T(27, s), 0.4 + 0.6 * (s - 8) / 7, 1.3)
    put_riser(T(26), T(28), 0.6)

    # ---- outro (bars 28-31) -----------------------------------------------
    put_kick(T(28))
    put_impact(T(28), 1.0)
    put_crash(T(28), 1.1)
    stab = sum(supersaw(mtof(m), int(3.0 * SR), voices=7, detune=0.2) for m in CHORDS["Am9"]["pad"] + [81])
    ts = tt(stab.shape[1])
    add(B["lead"], filt(stab, "low", 6000, 2) * np.exp(-ts / 0.7), T(28), 0.12)
    add(B["bass"], sub_note(mtof(45), 3 * BAR), T(28), 0.4)
    ev["bass"].append([T(28), 45, 3 * BAR])
    motif = [(29, 0, 81), (29, 4, 76), (29, 8, 72), (29, 12, 71), (30, 0, 69), (30, 8, 76), (31, 0, 81)]
    for (bar, s, m) in motif:
        add(B["bell"], fm_bell(mtof(m), 3.5, decay=1.4), T(bar, s), 0.15, pan=0.2 if s % 8 else -0.2)
        ev["bell"].append([round(T(bar, s), 4), m])

    return B, ev


# --------------------------------------------------------------------------
# mixing
# --------------------------------------------------------------------------
def make_ir(dur=2.6, rt60=2.1, predelay=0.018):
    n = int(dur * SR)
    t = tt(n)
    nz = noise(n, 2)
    bright = filt(nz, "low", 9000, 2)
    dark = filt(nz, "low", 2200, 2)
    mix = np.clip(t / 1.2, 0, 1)
    ir = bright * (1 - mix) + dark * mix
    ir *= np.exp(-6.91 * t / rt60) * (1 - np.exp(-t / 0.01))
    ir = np.concatenate([np.zeros((2, int(predelay * SR))), ir], axis=1)
    return ir / np.sqrt(np.sum(ir ** 2) / 2) * 0.5


def reverb(x, ir):
    out = np.stack([signal.oaconvolve(x[c], ir[c])[: x.shape[1]] for c in range(2)])
    return filt(out, "high", 220, 2)


def pingpong(x, d=STEP * 3, fb=0.42, taps=7):
    mono = x.mean(axis=0)
    out = np.zeros_like(x)
    sh = int(d * SR)
    cur = mono
    for k in range(1, taps + 1):
        cur = filt(cur, "low", 4200, 1) * fb if k > 1 else filt(cur, "low", 5000, 1) * 0.6
        ch = k % 2
        out[ch, sh * k:] += cur[: x.shape[1] - sh * k]
    return out


def sidechain_curve(kicks, depth, n, release=0.16):
    imp = np.zeros(n)
    for t in kicks:
        i = int(round(t * SR))
        if i < n:
            imp[i] = 1.0
    kl = int(0.5 * SR)
    kt = tt(kl)
    shape = np.exp(-kt / release) * (1 - np.exp(-kt / 0.002))
    duck = signal.oaconvolve(imp, shape)[:n]
    return 1.0 - depth * np.clip(duck, 0, 1)


def mixdown(B, ev):
    n = B["pad"].shape[1]
    # filter automation -------------------------------------------------
    pad_cut = automation([(0, 380), (T(3), 1500), (T(4), 1200), (T(8), 2600), (T(16), 1400),
                          (T(18), 1800), (T(19, 12), 6000), (T(20), 5200), (T(28), 6000),
                          (T(29.5), 1600), (60, 500), (70, 500)], n)
    B["pad"] = lp_sweep(B["pad"], pad_cut, q=0.9)
    arp_cut = automation([(0, 600), (T(4), 700), (T(8), 3600), (T(16), 3600), (70, 3600)], n)
    B["arp"] = lp_sweep(B["arp"], arp_cut, q=1.4)

    # sidechain ----------------------------------------------------------
    sc = sidechain_curve(ev["kick"], 0.72, n)
    sc_soft = sidechain_curve(ev["kick"], 0.35, n)
    for k in ("pad", "bass"):
        B[k] *= sc[None]
    for k in ("arp", "lead"):
        B[k] *= sc_soft[None]

    # section dynamics: build < groove < drop, so the drop really lands
    tsec = tt(n)
    sec_gain = np.where(tsec < T(8), 0.66, np.where(tsec < T(16), 0.8, 1.0))
    for k in ("kick", "clap", "hats", "bass", "arp"):
        B[k] *= sec_gain[None]

    # gap of silence on the last beat before the drop
    g0, g1 = int(T(19, 12) * SR), int(T(20) * SR)
    gate = np.ones(n)
    gate[g0:g1] = 0.0
    ramp = int(0.012 * SR)
    gate[g0 - ramp:g0] = np.linspace(1, 0, ramp)
    for k in ("pad", "bass", "bell", "arp", "perc"):
        B[k] *= gate[None]

    ir = make_ir()
    send = (B["clap"] * 0.22 + B["perc"] * 0.2 + B["pad"] * 0.35 + B["arp"] * 0.3 +
            B["lead"] * 0.3 + B["bell"] * 0.55 + B["fx"] * 0.2)
    wet = reverb(send, ir) * sc_soft[None]
    dsend = B["arp"] * 0.3 + B["lead"] * 0.28 + B["bell"] * 0.3
    dly = pingpong(dsend)

    dry = sum(B.values())
    mix = dry + wet * 0.9 + dly * 0.55
    mix = filt(mix, "high", 28, 2)[:, :N]

    # master: normalise, glue with a soft clipper, normalise to -1 dBFS
    mix /= np.max(np.abs(mix))
    drive = 1.6
    mix = np.tanh(mix * drive) / np.tanh(drive)
    t = tt(N)
    fade = np.clip(t / 0.03, 0, 1) * np.clip((DUR - t) / 2.2, 0, 1) ** 1.5
    mix *= fade[None]
    mix *= 10 ** (-1 / 20) / np.max(np.abs(mix))
    return mix


# --------------------------------------------------------------------------
# analysis for the visuals
# --------------------------------------------------------------------------
def analyse(mix):
    mono = mix.mean(axis=0)
    nfft = 4096
    win = np.hanning(nfft)
    pad = np.pad(mono, (nfft, nfft))
    freqs = np.fft.rfftfreq(nfft, 1 / SR)
    nb = 48
    edges = np.geomspace(32, 16000, nb + 1)
    idx = [np.where((freqs >= edges[i]) & (freqs < edges[i + 1]))[0] for i in range(nb)]
    idx = [ix if len(ix) else np.array([np.argmin(np.abs(freqs - edges[i]))]) for i, ix in enumerate(idx)]
    spec = np.zeros((NFRAMES, nb))
    rms = np.zeros(NFRAMES)
    low = np.zeros(NFRAMES)
    high = np.zeros(NFRAMES)
    for f in range(NFRAMES):
        c = int(f / FPS * SR) + nfft
        seg = pad[c - nfft // 2: c + nfft // 2]
        mag = np.abs(np.fft.rfft(seg * win)) ** 2
        spec[f] = [mag[ix].mean() for ix in idx]
        rms[f] = np.sqrt(np.mean(seg[nfft // 2 - 1024: nfft // 2 + 1024] ** 2))
        low[f] = mag[(freqs > 30) & (freqs < 160)].sum()
        high[f] = mag[(freqs > 3000)].sum()
    # tilt compensation so highs are visible, then dB -> 0..1
    spec *= (np.arange(nb) / nb * 3 + 1)[None] ** 2
    db = 10 * np.log10(spec + 1e-12)
    top = np.percentile(db, 99.5)
    s01 = np.clip((db - (top - 60)) / 60, 0, 1)
    # visual smoothing: fast attack, slow release
    sm = np.zeros_like(s01)
    for f in range(NFRAMES):
        sm[f] = s01[f] if f == 0 else np.maximum(s01[f], sm[f - 1] * 0.86)

    def norm(x):
        x = x / (np.percentile(x, 99.5) + 1e-12)
        return np.clip(x, 0, 1)

    # waveform envelope, 240 points per second
    wps = 240
    hop = SR // wps
    w = np.abs(mono[: hop * wps * int(DUR)]).reshape(-1, hop).max(axis=1)
    return dict(
        bands=nb,
        spectrum=np.round(sm, 2).tolist(),
        rms=np.round(norm(rms), 3).tolist(),
        low=np.round(norm(np.sqrt(low)), 3).tolist(),
        high=np.round(norm(np.sqrt(high)), 3).tolist(),
        wavePerSec=wps,
        wave=np.round(w / w.max(), 3).tolist(),
    )


def main():
    B, ev = build_song()
    mix = mixdown(B, ev)
    os.makedirs(os.path.join(ROOT, "public"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "src", "data"), exist_ok=True)
    wavfile.write(os.path.join(ROOT, "public", "music.wav"), SR, (mix.T * 32767).astype(np.int16))

    def r(x):
        return [round(v, 4) for v in x] if isinstance(x, list) else round(x, 4)

    score = {
        "bpm": BPM, "beat": BEAT, "bar": BAR, "step": STEP, "duration": DUR, "fps": FPS,
        "sections": [{"name": n, "start": T(a), "end": T(b), "bars": [a, b]} for n, a, b in SECTIONS],
        "events": {k: (sorted(r(v) for v in vals) if vals and not isinstance(vals[0], list)
                       else sorted(vals, key=lambda e: e[0])) for k, vals in ev.items()},
        "analysis": analyse(mix),
    }
    with open(os.path.join(ROOT, "src", "data", "audio.json"), "w") as f:
        json.dump(score, f, separators=(",", ":"))
    peak = 20 * np.log10(np.max(np.abs(mix)))
    rms = 20 * np.log10(np.sqrt(np.mean(mix ** 2)))
    print(f"wrote music.wav  {N / SR:.3f}s  peak {peak:.2f} dBFS  rms {rms:.2f} dBFS")
    print("events:", {k: len(v) for k, v in ev.items()})


if __name__ == "__main__":
    main()
