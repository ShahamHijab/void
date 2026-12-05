#!/bin/sh
# Re-bake the mannequin + garments and copy them into public/models.
# Needs: python3 with numpy, scipy, scikit-image, opencv-python.  (shape.json comes from src/components/three/shape.ts)
set -e
cd "$(dirname "$0")"
export VOID_BAKE_OUT="${VOID_BAKE_OUT:-/tmp/bake}"
python3 bake_body.py
for w in shared gown abaya patchwork tunic; do python3 garments.py $w; done
cp "$VOID_BAKE_OUT"/shared.* "$VOID_BAKE_OUT"/gown.* "$VOID_BAKE_OUT"/abaya.* "$VOID_BAKE_OUT"/patchwork.* "$VOID_BAKE_OUT"/tunic.* ../../public/models/
echo "done - previews are in $VOID_BAKE_OUT/prev_*.png"
