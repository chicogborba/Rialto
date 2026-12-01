#!/bin/zsh
# Quick look: finishes the table at full quality, then chair and set at half resolution and half the frames.
cd "$(dirname "$0")/.."
B=/Applications/Blender.app/Contents/MacOS/Blender
F=/private/tmp/claude-501/-Users-franciscoborba-Documents-switchyard/268c36b8-3032-4e34-8ea3-be9108ec266d/scratchpad/kanii/frames
for shot in chair set; do
  case $shot in chair) n=269;; set) n=359;; esac
  mkdir -p $F/$shot
  STEP=2 SAMPLES=8 RT=0 $B -b -P blender/kanii_scene.py -- $shot 0 $n $F/$shot 50 2>&1 | grep -E "rror|Trace" | tail -2
  ffmpeg -nostdin -y -loglevel error -framerate 15 -pattern_type glob -i "$F/$shot/f_*.png" -vf "scale=1920:1080:flags=lanczos,fps=30" -c:v libx264 -crf 16 -pix_fmt yuv420p public/kanii2/$shot.mp4
  echo "done $shot"
done
echo "all done"
