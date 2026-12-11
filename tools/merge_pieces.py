#!/usr/bin/env python3
"""Fix the segmentation from draw-your-font before labelling.

  python3 merge_pieces.py SEGDIR CLEAN.png 7+8 35+36      # join pieces of one character (e.g. H split in two, i and its dot)
  python3 merge_pieces.py SEGDIR CLEAN.png --pad-top 114 115  # i/j whose dot was lost: add room above so they sit at x-height

SEGDIR is the folder made by `node src/cli.js segment ... -d SEGDIR`; CLEAN.png is the image you segmented.
For a merge, the first id keeps the merged character; label the other ids "" (skip).
"""
import cv2, json, sys, numpy as np, os
if len(sys.argv) < 4: print(__doc__); sys.exit(1)
seg, img_path, args = sys.argv[1], sys.argv[2], sys.argv[3:]
J = json.load(open(os.path.join(seg, "blobs.json"))); B = {b["id"]: b for b in J["blobs"]}; pad = J["pad"]
img = cv2.imread(img_path, 0)
if img is None: sys.exit(f"cannot read {img_path}")
def write_crop(b, box):
    h = box["y1"] - box["y0"] + 1 + 2 * pad; w = box["x1"] - box["x0"] + 1 + 2 * pad
    c = np.full((h, w), 255, np.uint8)
    c[pad:pad + box["y1"] - box["y0"] + 1, pad:pad + box["x1"] - box["x0"] + 1] = img[box["y0"]:box["y1"] + 1, box["x0"]:box["x1"] + 1]
    c = np.where(c > 127, 255, 0).astype(np.uint8)
    cv2.imwrite(os.path.join(seg, b["crop"]), cv2.cvtColor(c, cv2.COLOR_GRAY2BGR))
    b["box"] = box; b["cropSize"] = {"width": w, "height": h}
mode = "merge"
for a in args:
    if a == "--pad-top": mode = "pad"; continue
    if mode == "merge":
        ids = [int(x) for x in a.split("+")]
        bs = [B[i]["box"] for i in ids]
        box = {"x0": min(b["x0"] for b in bs), "y0": min(b["y0"] for b in bs), "x1": max(b["x1"] for b in bs), "y1": max(b["y1"] for b in bs)}
        write_crop(B[ids[0]], box); print(f"merged {a} into {ids[0]} (label the others as \"\")")
    else:
        b = B[int(a)]; p = os.path.join(seg, b["crop"]); c = cv2.imread(p)
        extra = int(c.shape[0] * 0.55)
        c = np.vstack([np.full((extra, c.shape[1], 3), 255, np.uint8), c]); cv2.imwrite(p, c)
        b["cropSize"]["height"] += extra; b["box"]["y0"] -= extra; print(f"padded {a} (LazyPen does not add dots; better: merge the dot if it exists)")
json.dump(J, open(os.path.join(seg, "blobs.json"), "w"))
