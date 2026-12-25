# Making a LazyPen handwriting font (instructions for Claude)

You are helping a student turn a photo of their handwriting into font files for **LazyPen**
(a local tool that writes text in their handwriting). Work through these steps yourself with
your code tools. The student is usually **not technical**: never ask them to choose thresholds, formats or
tools. Choose what works best, and ask only when a decision is really theirs or a photo has to be retaken.

**What you deliver:** one or more `.ttf` fonts made from the student's own letters, a glyph sheet
image of every font, and a short note of anything that could not be made well.

The fonts are built with [draw-your-font](https://github.com/danilo-znamerovszkij/draw-your-font)
(MIT). Helper scripts live in this repo's [`tools/`](../tools) folder.

---

## 0. Set up

```bash
git clone --depth 1 https://github.com/danilo-znamerovszkij/draw-your-font.git
cd draw-your-font && npm install --omit=dev && cd ..
git clone --depth 1 https://github.com/aIi-raza/LazyPen.git lazypen   # for tools/
pip install opencv-python-headless numpy scikit-image fonttools
```

If cloning is blocked in your environment, fetch the raw files you need instead
(`tools/prep_ink.py`, `tools/merge_pieces.py`, `tools/marker_to_pen.py`).

## 1. Look at the photo first

Open the image and check, before any processing:

| Check | What to do |
|---|---|
| Rotated? | Use `--rotate 90/180/270` in step 2. Text must read left to right, top to bottom. |
| Background around the paper (desk, hand, sleeve)? | Use `--crop x,y,w,h` to keep only the paper. |
| Ink colour | Blue or red ink is separated by colour, which also ignores hand shadows. Black/pencil uses darkness. |
| Ruled notebook lines? | Add `--remove-lines`. |
| Letter size | `prep_ink.py` prints the median letter height. **Under ~30 px means the photo was compressed** (WhatsApp, screenshot). Ask for the original photo sent as a file — it makes a big difference. Continue only if they cannot. |
| Pen or marker? | Marker strokes are thick; see step 6. A pen photo always gives better body text. |
| How many sets? | Count how many times the alphabet is written. Each clean set becomes one font, and LazyPen picks a random set for every letter — that is what makes the writing look natural. |

## 2. Clean the ink

```bash
python3 lazypen/tools/prep_ink.py photo.jpg clean.png [--rotate 90] [--crop x,y,w,h] [--remove-lines]
```

Look at `clean.png` (view it, do not guess):
- letters broken into pieces or faint strokes missing → lower `--threshold` (e.g. 38)
- loops filled in (e, a, o solid), specks everywhere → raise `--threshold` (e.g. 60)
- leftover ruled-line dashes touching letters → `--remove-lines`, or erase them in the image with a few OpenCV operations

## 3. Find the characters

```bash
node draw-your-font/src/cli.js segment clean.png -d seg
```

Open `seg/contact-1.png`. Every piece has a red id number, in reading order (row by row).
Common problems and fixes:
- **One letter in two pieces** (H, K, a split letter, i or j with its dot, `!`, `?`, quotes):
  `python3 lazypen/tools/merge_pieces.py seg clean.png 7+8 35+36` — the first id keeps the letter.
- **Two letters touching** → raise the threshold in step 2, or separate them in `clean.png` with a thin white line, then segment again.
- **Specks and line fragments** → label them `""` (skip).
- **i / j whose dot was lost in the photo** → `merge_pieces.py seg clean.png --pad-top <id>` so the stem sits at
  lowercase height (otherwise it is drawn as tall as `l`).

## 4. Label each set

Students who used LazyPen's guided setup copied these rows, in this order, once per set. Use the order to
label, but check it against the contact sheet: people skip characters and break rows differently.

```text
A B C D E F G H I
J K L M N O P Q R
S T U V W X Y Z
a b c d e f g h i
j k l m n o p q r
s t u v w x y z
0 1 2 3 4 5 6 7 8 9
! ? . , : ; ( ) [ ]
" ' - + = / % &
```

Write one labels file per set: `{"<id>": "<character>", ...}`, `""` for pieces to skip.
Map ids carefully by reading the contact sheet row by row — an off-by-one after a skipped
fragment shifts every later letter (check this explicitly).

- Set A = the cleanest set. Give it **every** character.
- Set B, C… = the other sets. For any letter that is broken or messy in that set, use the id of
  the same letter from set A instead, so every font is complete.
- Digits and punctuation the student wrote: `! ? . , : ; ( ) [ ] { } < > " ' - + = / % &`.
  Very small marks (full stop, comma, quotes) are often lost; it is fine to leave them out —
  LazyPen draws missing punctuation with pen strokes that match.

## 5. Build and check

```bash
cd draw-your-font
node src/cli.js build -d ../seg --labels ../labelsA.json --name "<Name> A" -o ../out/<Name>-A.ttf --formats ttf,woff2
cp ../seg/glyphs.png ../out/<Name>-A-glyphs.png
# repeat for B, C…
```

Open every glyph sheet and look at each character. Fix and rebuild until:
- every letter is readable on its own (compare `l`/`I`/`1`, `o`/`0`, `u`/`v`, `x`, `r`)
- nothing is cut off, no stray marks inside a letter box
- `i` and `j` are lowercase height, `g j p q y` hang below the line

If a letter is unreadable in every set, leave it out of the fonts and note it: in the profile
it can be added to the "always hand-draw" list (for `x` and punctuation), or another font covers it.

## 6. Written with a marker?

Thick marker strokes look blobby at text size. Two options:
- Use the marker fonts **only for headings** (role `marker` in the profile) and ask for a pen page for body text.
- Or convert: `python3 lazypen/tools/marker_to_pen.py seg seg_pen`, then build from `seg_pen`.
  Letters whose loops were filled solid (often e, a, o, d) come out wrong — swap them from another set or drop them.

## 7. Hand over

Give the student:
1. the `.ttf` files (one per set) and the glyph sheets,
2. one sentence on anything missing or weak (e.g. "the full stop was too small to capture; LazyPen will draw it"),
3. the spacing value for the profile: fonts from draw-your-font need **`spacing 0.88`**.

If the student asked for a profile (the guided setup always does), don't stop here: show the glyph sheets and go
straight on to [PROFILE.md](PROFILE.md). What they need in the end is **one** `…-lazypen-profile.json` file.
