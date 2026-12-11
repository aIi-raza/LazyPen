#!/usr/bin/env python3
"""Clean a photo of handwriting into black ink on white, ready for draw-your-font.

  python3 prep_ink.py photo.jpg clean.png [--ink auto|dark|blue|red] [--threshold 45]
                      [--scale 2.5] [--rotate 0|90|180|270] [--crop x,y,w,h] [--remove-lines]

--ink        auto picks coloured ink (blue/red) when the photo has it; coloured ink is
             separated by colour, which ignores grey hand shadows completely.
--threshold  higher = thinner strokes and fewer specks; lower = keeps faint strokes.
             Look at the result: letters broken into pieces -> lower it; loops filled in -> raise it.
--scale      upscaling before thresholding (2-3 for phone photos; smooths the traced outlines).
--remove-lines  removes ruled notebook lines and long divider lines.
Needs: pip install opencv-python-headless numpy
"""
import argparse, cv2, numpy as np
ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("out")
ap.add_argument("--ink", default="auto", choices=["auto", "dark", "blue", "red"])
ap.add_argument("--threshold", type=float, default=None)
ap.add_argument("--scale", type=float, default=2.5)
ap.add_argument("--rotate", type=int, default=0, choices=[0, 90, 180, 270])
ap.add_argument("--crop", default=None)
ap.add_argument("--remove-lines", action="store_true")
a = ap.parse_args()

im = cv2.imread(a.src)
if im is None: raise SystemExit(f"cannot read {a.src}")
if a.rotate: im = cv2.rotate(im, {90: cv2.ROTATE_90_CLOCKWISE, 180: cv2.ROTATE_180, 270: cv2.ROTATE_90_COUNTERCLOCKWISE}[a.rotate])
if a.crop:
    x, y, w, h = map(int, a.crop.split(",")); im = im[y:y + h, x:x + w]
f = im.astype(np.float32); b, g, r = f[..., 0], f[..., 1], f[..., 2]
ink = a.ink
if ink == "auto":
    ink = "blue" if np.percentile(b - r, 99.5) > 45 else "red" if np.percentile(r - b, 99.5) > 45 else "dark"
if ink == "dark": sig = 255 - (0.3 * r + 0.59 * g + 0.11 * b)     # darkness
elif ink == "blue": sig = b - r                                     # blueness
else: sig = r - b                                                   # redness
# subtract the local background so shadows and uneven light disappear
k = max(31, (min(im.shape[:2]) // 25) | 1)
bg = cv2.medianBlur(np.clip(sig + 64, 0, 255).astype(np.uint8), k).astype(np.float32) - 64
d = sig - bg
d = cv2.resize(d, None, fx=a.scale, fy=a.scale, interpolation=cv2.INTER_CUBIC)
d = cv2.GaussianBlur(d, (0, 0), 0.4 * a.scale)
th = a.threshold if a.threshold is not None else (50 if ink != "dark" else 45)
if a.remove_lines:
    # long horizontal structures in the smooth signal = ruled lines; subtract them before thresholding
    L = int(45 * a.scale)
    lines = cv2.morphologyEx(np.clip(d, 0, None), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_RECT, (L, 1)))
    lines = cv2.dilate(lines, cv2.getStructuringElement(cv2.MORPH_RECT, (1, int(1.5 * a.scale) | 1)))
    d = d - lines * 1.15
m = (d > th).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
keep = np.zeros(n, bool)
min_area = int(8 * a.scale * a.scale)
for i in range(1, n):
    x, y, w, h, area = st[i]
    if area < min_area: continue
    if w > 6 * h and w > 120 * a.scale: continue          # long thin line, not a letter
    if a.remove_lines and h <= 3.5 * a.scale and w > 2.5 * h: continue   # leftover dash of a ruled line
    keep[i] = True
out = 255 - keep[lab].astype(np.uint8) * 255
cv2.imwrite(a.out, out)
hs = [st[i][3] for i in range(1, n) if keep[i]]
med = float(np.median(hs)) / a.scale if hs else 0
print(f"ink={ink} threshold={th} pieces={int(keep.sum())} median letter height in the photo ~{med:.0f}px")
if med and med < 30:
    print("WARNING: letters are small in this photo; ask for the original full-resolution photo (not a WhatsApp/screenshot copy).")
