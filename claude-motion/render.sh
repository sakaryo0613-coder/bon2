#!/usr/bin/env bash
# Full pipeline: synthesize the soundtrack -> render 3,600 frames -> mux to MP4.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out

echo "▸ 1/3  synthesizing soundtrack (NumPy/SciPy)"
python3 audio/synth.py
python3 tools/make_grain.py

echo "▸ 2/3  rendering video (Remotion, 1920x1080 @ 60 fps)"
npx remotion render src/index.ts ClaudeFilm out/video.tmp.mp4 \
  --muted --concurrency="${CONCURRENCY:-4}" --log=info

echo "▸ 3/3  muxing audio (AAC 320 kbps) + faststart"
ffmpeg -y -loglevel error -i out/video.tmp.mp4 -i public/music.wav \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -ar 48000 \
  -movflags +faststart -shortest out/claude-60s.mp4
rm -f out/video.tmp.mp4

ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate \
  -show_entries format=duration,size -of compact out/claude-60s.mp4
echo "✓ out/claude-60s.mp4"
