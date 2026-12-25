<img src="docs/logo.png" width="96" alt="LazyPen logo: a sleeping cat with a pen nib for a tail">

# LazyPen

**Type your assignment — get scanned-looking pages in *your own* handwriting.**

LazyPen is a single offline web page. Paste text (for example the answer an LLM gives you), and it
writes it out by hand: your letters, your page layout, hand-ruled tables, stacked fractions,
hand-drawn graphs and flowcharts, highlighter, crossed-out words — then adds a phone-scanner look
(paper grain, lighting, slight tilt) and exports a PDF or JPGs.

![LazyPen](docs/screenshot.png)

| Sample page (default profile) | |
|---|---|
| ![page 1](docs/sample-page-1.jpg) | ![page 2](docs/sample-page-2.jpg) |

## Use it

**Online:** [https://aii-raza.github.io/LazyPen/](https://aii-raza.github.io/LazyPen/) — try it right away in your browser.

**On your computer (recommended):**
1. Download [`LazyPen.html`](LazyPen.html) (or the whole repo as ZIP: *Code → Download ZIP*).
2. Open it in Chrome or Edge. That's it — no install, no account, nothing is uploaded.
3. *Windows, optional:* put the folder somewhere permanent and double-click
   `Create desktop shortcut.cmd` to get a LazyPen app window with its own icon.

## Every assignment

1. Click **Copy AI prompt** (top right).
2. In ChatGPT / Claude: paste the prompt, then attach or paste your assignment.
3. Paste the answer into the **Text** section. You can also paste straight from Word or a website.
4. If it contains `[[figure: …]]`, draw that figure, take a photo and paste it in the **Figures** section (Ctrl+V).
5. **Download PDF.**

## Make it write like *you*

Out of the box LazyPen uses a neutral handwriting font (Patrick Hand) and a common layout. To get your
own handwriting and your own format, follow **[CUSTOMIZE.md](CUSTOMIZE.md)** — Claude builds your font
and your profile from photos in about 15 minutes, using the guides in [`claude/`](claude).
You can also add `.ttf` fonts and change every part of the look in the sidebar: **Styles, Paper, Pens, Headings, Scan**.

## What it understands

~~~text
TITLE: Computer Networks            → centered title          # Question-1:   → question heading
## (a) Part title                   → part heading            ### Solution:   → label
- point                             → bullet                  | a | b |       → hand-ruled table
$$ x = \frac{-b}{2a} $$             → equation, = aligned     $$ \boxed{27} $$ → boxed answer
==key term==                        → highlighter             ~~word~~        → crossed out
```graph / ```flow                  → drawn for you           [[figure: …]]   → your own drawing
~~~

You don't have to type these codes: the **Insert** button has a form for each of them.
Full list in the app's **How to write** section.

## Features

- Your own fonts: several pen sets used at random per letter, a marker set for headings
- Guided setup for your own handwriting: checks your photo and the finished file, and tells you what to do if something is wrong
- Select words or lines on the page by dragging and format them: pen or marker, colour, thickness, size, underline, highlight, cross out, alignment. Turn a line into a heading or bullet, undo and redo, or change all similar items at once
- Double-click a line on the page to type in it. Tables, equations, charts, flowcharts and code open in a form with a live preview
- Insert button for tables, ready-made equations, charts, flowcharts, pictures, code and new pages
- Smart paste: headings, bullets, tables, equations and highlights from ChatGPT, Word, Excel or a website become LazyPen's format
- Fit to pages: asks for a number of pages and adjusts size and spacing a little, only as far as it looks natural
- Your own paper: a photo of an empty notebook page becomes the paper, and the writing sits on its lines
- Automatic backup to a folder you pick (Chrome and Edge), and a weekly reminder in other browsers
- Ready-made styles, and your own saved ones
- Profiles: layout, fonts, LLM prompt and format guide in one importable file
- Scan looks: scanner app, warm paper, magic colour, photocopy, black & white, phone photo
- Show-through like real paper: the mirrored back of each sheet (written on both sides) or the faint sheet underneath
- Figure photos cleaned into pen ink, kept in colour, or placed as is
- Redo a single page, optional ink smudges and eraser marks
- Plain, lined, graph and dotted paper with margin lines on one side, both or none; the writing sits on the printed lines
- A4, US Letter and US Legal sizes
- Tells you when a new version is on GitHub
- Projects saved locally, light/dark theme, fast preview for long assignments
- PDF (150/200 dpi) and JPG export

## Privacy

Everything runs in your browser. Projects, fonts and profiles are stored only on your computer.

## Use it responsibly

LazyPen is great for notes, study sheets and practice. If your course requires work to be
handwritten by you, follow your institution's rules.

## Build from source

You only need this to change LazyPen itself. Install [Node.js](https://nodejs.org), then in this folder:

```text
npm install        once
npm run dev        try changes live in the browser
npm run build      write the finished LazyPen.html
```

Don't edit `LazyPen.html` by hand, it is rebuilt from [`src/`](src):

- `src/engine/`: draws the pages (parsing, layout, pen, equations, diagrams, scan effects)
- `src/app/`: projects, figures, preview, export, handwriting profile
- `src/ui/`: the interface (React)
- `src/styles/`, `src/text/`, `src/fonts/`: design, default texts, built-in fonts

## Credits

Built with [draw-your-font](https://github.com/danilo-znamerovszkij/draw-your-font) (font making),
[jsPDF](https://github.com/parallax/jsPDF), [JSZip](https://stuk.github.io/jszip/),
[Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) and [Playpen Sans](https://fonts.google.com/specimen/Playpen+Sans).
See [THIRD_PARTY.md](THIRD_PARTY.md). LazyPen is MIT licensed.
