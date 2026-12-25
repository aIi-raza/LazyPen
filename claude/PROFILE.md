# Making a LazyPen profile (instructions for Claude)

A **profile** makes LazyPen write like one particular student: their handwriting fonts, how they lay
out a page, the prompt they give an LLM, and their format guide. It is one `.json` file the student
adds in **LazyPen → Settings → Make it yours → Add the file**.

**Inputs:** photos of 2–4 pages the student wrote by hand, and their font files (from
[FONT.md](FONT.md), or fonts they attach). **Output:** `<name>-lazypen-profile.json`.

---

**No assignment photos?** Then skip sections 1–4. Pass only the fonts, `--nameblock`, `--ink` and `--headink`
to `make_profile.py`, and leave out `--layout`, `--prompt` and `--guide`. LazyPen fills in its standard ones.

## 1. Study the pages

Look closely at every photo and write down, as a short list, what is consistent across pages:

- **Name block** – what it contains (name / class / section / roll number), where it sits (top right / left / centre), size.
- **Title** – course and assignment lines: alignment, CAPITALS or Small Caps or as written, ink colour, underlined?
- **Question headings** (`# …`) – exact wording (`Question-1:`, `Q1.`, `Question No. 1`, `Task 1`), alignment, case, colour, underline, bolder (marker)?
- **Parts** (`## …`) – `(a)`, `a)`, `Part A`, `i.` …; same style points.
- **Labels** (`### …`) – words they use (`Given:`, `Solution:`, `Ans:`, `Explanation:`, `Formula:`), colour.
- **Bullets** – dots in the margin, indented dots, dashes, arrows, or no bullets at all.
- **Body** – ink colour, how spaced the lines are, wide or tight word gaps, stretched to the right margin or ragged.
- **Equations** – centred or at the left; do they box final answers? underline them?
- **Tables** – header in heading colour or the same ink; lines between rows?
- **Writing style** – short points or paragraphs, how they show working, how they finish an answer.

Do not record anything you cannot see. Personal details in the name block come only from the
pages or from the student; ask if unsure.

## 2. Layout section

Fill only what differs from the defaults (shown in **bold**). Sizes are multiples of the body text size.

```jsonc
"layout": {
  "nameBlock": {"position": "top-right", "size": 0.88},          // top-right | top-left | top-center | none
  "title":     {"align": "center", "case": "smallcaps", "color": "head", "size": 1.12, "underline": "none", "marker": true},
  "h1":        {"align": "left", "case": "smallcaps", "color": "head", "size": 1.15, "underline": "none", "marker": true, "indent": -0.35, "spaceBefore": 0.55},
  "h2":        {"align": "left", "case": "as-is", "color": "body", "size": 1.02, "underline": "none", "marker": true, "indent": -0.4, "spaceBefore": 0.4},
  "h3":        {"align": "left", "case": "as-is", "color": "head", "size": 1.02, "underline": "none", "marker": true, "indent": -0.3, "spaceBefore": 0.3},
  "bullets":   {"style": "margin-dot"},                           // margin-dot | dot | dash | arrow | star
  "body":      {"lineHeight": 1.3, "wordGap": 1.25},               // lineHeight 1.1–1.9, wordGap 0.9–1.8
  "equations": {"align": "center", "color": "body"},                               // center | left
  "tables":    {"header": "head", "color": "body"},                // header = ink of the header row
  "code":      {"color": "body"},
  "diagrams":  {"color": "body"}
}
```

- `align`: left | center | right · `case`: as-is | smallcaps | upper | lower · `color`: head | body
  (head = the heading ink, body = the normal pen), or a fixed ink: black | blue | red | green | purple | brown | pencil | `#rrggbb`.
  Prefer head/body, so the student can change their pens in one place · `underline`: none | single | double ·
  `marker`: heading written bolder (needs the student's **Marker** heading setting on, the default).
- `size` and `weight` (line thickness, 1 = normal, 0.4–2.4) also work on `body`, `equations`, `tables`, `code` and `nameBlock`;
  `diagrams` takes `weight` only.
- `indent` moves a left-aligned heading into the margin (negative) or inwards (positive), in text-size units.

Also set `defaults` (applied to new projects): `nameblock` (lines joined with `\n`),
`paper` (`plain` | `ruled` | `grid` | `dots`), `margins` (`left` | `both` | `none`), `lineGap` (`7` | `8` | `9` | `10`, mm between lines on printed paper), `bodyInk` and `headInk` (`black` | `blue` | `red` | `green` | `purple` | `brown` | `pencil` | `#rrggbb`), `marker` (`1` headings in marker | `0` same pen), `penWeight` and `markerWeight` (thickness, `0.4`–`2`).

## 3. Their LLM prompt

The student copies this prompt into ChatGPT/Claude together with an assignment, and pastes the answer
into LazyPen. Start from [prompt-template.md](prompt-template.md) and make it theirs:

- their exact heading wording in the example and rules (`# Q1.` instead of `# Question-1:` if that is what they write)
- the labels they use, in the order they use them
- how they show working (one step per line? units written each time? final answer boxed?)
- how long their answers are, and their tone (short points vs paragraphs)
- keep **all** LazyPen markup rules from the template exactly — LazyPen only understands that markup.

## 4. Their format guide

Blocks that start with `## <what it is>` followed by example lines, using **their** wording.
Start from [guide-template.txt](guide-template.txt) and change the examples (headings, labels) to match.

## 5. Package it

```bash
python3 lazypen/tools/make_profile.py --name "Sara Khan" --author "Sara Khan" --out sara-khan-lazypen-profile.json \
  --font body Sara-A.ttf --spacing 0.88 \
  --font body Sara-B.ttf --spacing 0.88 \
  --layout layout.json --prompt prompt.txt --guide guide.txt \
  --nameblock 'Sara Khan\nBSCS-5B\n221044' --ink blue --headink black
```

- Every pen set is `--font body FILE --spacing 0.88` (draw-your-font fonts). Ordinary fonts: `--spacing 0.95`.
- A font only for some characters: add `--only '!?()'`; never for some: `--exclude 0`.
- Characters a font draws badly (often `x`): `--hand x` — LazyPen draws them with pen strokes.
- Heading fonts written with a marker: `--font marker FILE --spacing 0.88`.

`make_profile.py` checks the result and prints `CHECK` lines for missing letters or a prompt that lost markup rules.
Fix those and run it again until it says `OK`. Never write the `.json` by hand: the fonts are too long to retype.

Give the student that one `.json` file as a download and tell them: **LazyPen → Settings (gear) → Make it yours →
Add the file.** LazyPen checks it too. If they come back with a list of problems or wrong letters, fix exactly those
and give them a complete new file. Mention that
they can still adjust anything in the **Style** tab or by clicking it on the page, and edit the prompt in the **Prompt** tab.

## Profile file reference

```jsonc
{
  "lazypen": 1,
  "name": "Sara Khan",
  "author": "Sara Khan",
  "layout": { ... },                         // section 2
  "defaults": {"nameblock": "Sara Khan\nBSCS-5B\n221044", "bodyInk": "blue", "headInk": "black"},
  "handDrawn": "x",                          // always drawn with pen strokes
  "fonts": [
    {"name": "Sara-A", "role": "body", "format": "ttf", "spacing": 0.88, "scale": 1, "stroke": 0.022, "data": "<base64>"},
    {"name": "Sara-punct", "role": "body", "only": "!?()", "spacing": 0.88, "data": "<base64>"}
  ],
  "use": {"body": {"sel": "<font id>", "all": true}, "marker": {"all": false}},  // optional: which font to write with, or mix all
  "prompt": "…their LLM prompt…",
  "guide": "## Title (centered, page 1)\nTITLE: …\n\n## …"
}
```

Up to 3 pen and 3 marker fonts (not counting fonts with `only`, which always add their characters). Several sets of the same hand → set `use.body.all` to `true` so letters vary. `make_profile.py` turns this on when you pass more than one pen font.

`stroke` thickens thin pens (0.03) or thins heavy ones (0.012). `scale` resizes a font that looks too big or small.
