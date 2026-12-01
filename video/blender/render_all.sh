#!/bin/zsh
# Renders the three Blender shots and encodes each as an mp4 (frames are removed afterwards).
cd "$(dirname "$0")/.."
B=/Applications/Blender.app/Contents/MacOS/Blender
for shot in table chair set; do
  case $shot in table) n=389;; chair) n=269;; set) n=359;; esac
  d="/private/tmp/claude-501/-Users-franciscoborba-Documents-switchyard/268c36b8-3032-4e34-8ea3-be9108ec266d/scratchpad/kanii/frames/$shot"
  mkdir -p "$d"
  SAMPLES=16 RT=0 $B -b -P blender/kanii_scene.py -- $shot 0 $n "$d" 100 2>&1 | grep -E "Saved|rror|Trace" | tail -2
  ffmpeg -nostdin -y -loglevel error -framerate 30 -i "$d/f_%04d.png" -c:v libx264 -crf 14 -pix_fmt yuv420p -movflags +faststart public/kanii2/$shot.mp4
  echo "done $shot"
done
