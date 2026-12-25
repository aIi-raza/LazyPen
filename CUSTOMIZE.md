# Make LazyPen write like you

You need: paper, your normal pen, a phone, and a [Claude](https://claude.ai) account.
Claude does the technical work by following the guides in this repo.

## Step 1 — Your handwriting font (≈10 min)

1. On **plain white paper**, with your **normal pen**, write:
   - `A–Z`, `a–z`, `0–9`
   - `! ? . , : ; ( ) [ ] " ' - + = / % &`
   - all of it **2–3 times** (each set becomes a variation, so your letters don't repeat identically)
   - normal size, letters not touching
2. Photograph it in daylight, from straight above, whole page in frame.
   Send the **original photo as a file** — WhatsApp and screenshots compress it and letters lose detail.
3. Open a new chat at claude.ai, attach the photo and paste:

```text
Please make a handwriting font for my LazyPen tool.
Read and follow the guide at https://github.com/aIi-raza/LazyPen/blob/main/claude/FONT.md step by step.
I've attached a photo of my handwriting: the alphabet (A–Z, a–z), digits 0–9 and punctuation, written 2–3 times with my normal pen on plain paper.
Give me the finished .ttf font file(s) and a glyph sheet image so I can check every letter.
```

Check the glyph sheets Claude shows you. Ask it to fix any letter that looks wrong.

## Step 2 — Your format (≈5 min)

In the **same chat**, attach photos of 2–4 pages of assignments you wrote by hand
(ideally with headings, a table or a calculation), and paste:

```text
Now please make my LazyPen profile.
Read and follow the guide at https://github.com/aIi-raza/LazyPen/blob/main/claude/PROFILE.md.
I've attached photos of assignments I wrote by hand. Study exactly how I lay out a page (name / roll number, title, question headings, sub-parts, labels, bullets, equations, tables, spacing) and how I write answers.
Use the font file(s) you made for me (or the ones I attach), and give me one …-lazypen-profile.json file to import into LazyPen.
```

## Step 3 — Import

Download the `…-lazypen-profile.json` file, then in LazyPen:
**Settings (gear icon) → Profile → Import profile.**

Your font, page layout, LLM prompt and format guide change at once. From now on, **Copy LLM prompt**
gives any LLM instructions to answer in *your* format.

## Prefer to do it by hand?

- **Style tab → Handwriting fonts → Add font file** — any `.ttf` / `.otf` handwriting font. Add several pen
  fonts made from the same hand and LazyPen picks one at random per letter.
- **Click anything on the page** — a small toolbar changes its pen, colour, thickness, size and more.
- **Style** tab — ready-made styles, paper, pens, headings, spacing, name block and scan look, all in one place.
- **Prompt** and **Guide** tabs — both are editable.
- **Export** your profile to back it up or share it with a friend.
