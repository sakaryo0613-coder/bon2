#!/usr/bin/env python3
"""
Objective A/V sync check for the rendered film.

1. Decodes the MP4 at low resolution and measures per-frame visual change
   (mean absolute luminance difference between consecutive frames).
2. Detects audio onsets from the muxed audio track itself (spectral flux).
3. Builds an event-locked average of visual change around the kick drums and
   around detected audio onsets, and reports the lag (in frames) at which the
   visuals respond. A peak at 0 (or +1) frame means picture and sound land together.
4. Writes a contact sheet of the scene key frames.

usage: python3 tools/verify_sync.py out/claude-60s.mp4
"""
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
video = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "out", "claude-60s.mp4")
W, H, FPS, SR = 160, 90, 60, 48000

raw = subprocess.run(
    ["ffmpeg", "-v", "error", "-i", video, "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
    capture_output=True, check=True,
).stdout
frames = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
nf = len(frames)
diff = np.zeros(nf)
diff[1:] = np.abs(np.diff(frames, axis=0)).mean(axis=(1, 2))

pcm = subprocess.run(
    ["ffmpeg", "-v", "error", "-i", video, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
    capture_output=True, check=True,
).stdout
audio = np.frombuffer(pcm, np.float32)

# spectral-flux onset strength per video frame
hop = SR // FPS
nfft = 2048
win = np.hanning(nfft)
padded = np.pad(audio, (nfft, nfft))
mags = []
for f in range(nf):
    c = f * hop + nfft
    mags.append(np.abs(np.fft.rfft(padded[c - nfft // 2 : c + nfft // 2] * win)))
mags = np.log1p(np.array(mags))
flux = np.zeros(nf)
flux[1:] = np.clip(np.diff(mags, axis=0), 0, None).sum(axis=1)

score = json.load(open(os.path.join(ROOT, "src", "data", "audio.json")))
kicks = np.array(score["events"]["kick"])

def locked(series, times, lo=-8, hi=12):
    lags = np.arange(lo, hi + 1)
    acc = np.zeros(len(lags))
    n = 0
    for t in times:
        f0 = int(np.ceil(t * FPS - 1e-6))
        if f0 + lo < 1 or f0 + hi >= nf:
            continue
        seg = series[f0 + lo : f0 + hi + 1]
        acc += seg / (np.median(series[max(1, f0 - 30) : f0 + 30]) + 1e-6)
        n += 1
    return lags, acc / max(n, 1), n

# audio onsets = local maxima of flux above a threshold
thr = np.percentile(flux, 90)
onsets = [i / FPS for i in range(2, nf - 2) if flux[i] > thr and flux[i] == flux[i - 2 : i + 3].max()]

print(f"video: {nf} frames ({nf / FPS:.3f} s), audio: {len(audio) / SR:.3f} s")
for name, times in [("kick drums (score)", kicks), ("audio onsets (detected)", np.array(onsets))]:
    lags, prof, n = locked(diff, times)
    peak = lags[np.argmax(prof)]
    print(f"\nvisual response locked to {name}: n={n}, peak at lag {peak:+d} frame(s)")
    top = prof.max()
    for l, v in zip(lags, prof):
        print(f"  {l:+3d} {'█' * int(40 * v / top)}")

# does the score match what is actually in the audio? (kick -> nearest detected onset)
on = np.array(onsets)
err = [on[np.argmin(np.abs(on - k))] - k for k in kicks if len(on)]
err = np.array(err)
print(f"\nscore vs. detected audio onsets: median |error| = {np.median(np.abs(err)) * 1000:.1f} ms "
      f"({np.mean(np.abs(err) < 1.5 / FPS) * 100:.0f}% of kicks within 1.5 frames)")

# contact sheet of key frames
keys = [2.5, 6.0, 9.6, 14.6, 17.5, 21.8, 24.5, 29.0, 31.6, 35.2, 37.75, 41.0, 45.5, 47.4, 52.2, 56.9]
cw, chh = 480, 270
sheet = Image.new("RGB", (cw * 4 + 24, chh * 4 + 24), (24, 24, 24))
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 16)
for i, ts in enumerate(keys):
    png = subprocess.run(
        ["ffmpeg", "-v", "error", "-ss", f"{ts}", "-i", video, "-frames:v", "1", "-vf", f"scale={cw}:{chh}", "-f", "image2pipe", "-vcodec", "png", "-"],
        capture_output=True, check=True,
    ).stdout
    im = Image.open(__import__("io").BytesIO(png)).convert("RGB")
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 70, 22], fill=(0, 0, 0))
    d.text((5, 2), f"{ts:5.2f}s", fill=(255, 210, 0), font=font)
    sheet.paste(im, ((i % 4) * (cw + 8), (i // 4) * (chh + 8)))
out = os.path.join(ROOT, "out", "contact-sheet.jpg")
sheet.save(out, quality=90)
print(f"\ncontact sheet -> {out}")
