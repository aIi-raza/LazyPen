#!/usr/bin/env python3
"""Turn thick marker strokes into pen-width strokes (trace the centre line, redraw thinner).
Use only when someone wrote their alphabet with a marker; a pen photo is always better.

  python3 marker_to_pen.py SEGDIR_MARKER SEGDIR_PEN [--width 0.045]

Copies SEGDIR_MARKER to SEGDIR_PEN and rewrites every crop. Letters whose loops were filled
solid in the photo (often e, a, o, d) come out wrong — check the glyph sheet and drop or swap them.
Needs: pip install opencv-python-headless scikit-image
"""
import cv2, json, sys, os, shutil, numpy as np
from skimage.morphology import skeletonize
if len(sys.argv) < 3: print(__doc__); sys.exit(1)
src, dst = sys.argv[1], sys.argv[2]
wf = float(sys.argv[sys.argv.index("--width") + 1]) if "--width" in sys.argv else 0.045
if os.path.exists(dst): shutil.rmtree(dst)
shutil.copytree(src, dst)
J = json.load(open(os.path.join(dst, "blobs.json")))
for b in J["blobs"]:
    p = os.path.join(dst, b["crop"]); ink = cv2.imread(p, 0) < 128
    r = max(2, int(round(b["cropSize"]["height"] * wf)))
    pen = cv2.dilate(skeletonize(ink).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
    pen = cv2.GaussianBlur(pen.astype(np.float32), (0, 0), r * .6) > .45
    cv2.imwrite(p, cv2.cvtColor(np.where(pen, 0, 255).astype(np.uint8), cv2.COLOR_GRAY2BGR))
print(f"rewrote {len(J['blobs'])} crops into {dst}")
