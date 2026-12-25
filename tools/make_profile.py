#!/usr/bin/env python3
"""Pack fonts + layout + prompt + format guide into one LazyPen profile (.json).

Usage (each font option applies to the --font just before it):
  python3 make_profile.py --name "Sara Khan" --out sara-lazypen-profile.json \
      --font body Sara-A.ttf --spacing 0.88 \
      --font body Sara-B.ttf --spacing 0.88 \
      --font body Sara-punct.ttf --only '!?,.()[]' \
      --font marker Sara-marker.ttf \
      --layout layout.json --prompt prompt.txt --guide guide.txt \
      --nameblock 'Sara Khan\\nBSCS-5B\\n221044' --hand x

  --font ROLE FILE   ROLE is body (pen, normal text) or marker (headings). .ttf or .otf.
     --only CHARS      use this font only for these characters
     --exclude CHARS   never use this font for these characters
     --spacing N       advance factor (draw-your-font fonts: 0.88; ordinary fonts: 0.95-1.0)
     --scale N         size factor (default 1.0)
     --stroke N        extra pen stroke as a fraction of size (default 0.022; thin fonts 0.03)
  --layout FILE      JSON with the layout section (see claude/PROFILE.md)
  --prompt FILE      the student's personal LLM prompt
  --guide FILE       format guide (blocks starting with '## Title')
  --nameblock TEXT   default name block, lines separated by \\n
  --hand CHARS       characters LazyPen should always draw with pen strokes
  --ink INK          default body ink        --headink INK
                     (black, blue, red, green, purple, brown, pencil or #rrggbb)
"""
import base64, json, sys

args = sys.argv[1:]
if not args or "-h" in args or "--help" in args:
    print(__doc__); sys.exit(0)
prof = {"lazypen": 1, "name": "", "author": "", "layout": {}, "defaults": {}, "handDrawn": "", "fonts": []}
out = None
i = 0
def nxt():
    global i
    i += 1
    if i >= len(args): sys.exit(f"missing value after {args[i-1]}")
    return args[i]
while i < len(args):
    a = args[i]
    if a == "--font":
        role = nxt(); path = nxt()
        if role not in ("body", "marker"): sys.exit("font role must be body or marker")
        fmt = path.rsplit(".", 1)[-1].lower()
        if fmt not in ("ttf", "otf"): sys.exit("fonts must be .ttf or .otf")
        prof["fonts"].append({"name": path.replace("\\", "/").rsplit("/", 1)[-1].rsplit(".", 1)[0], "role": role, "format": fmt,
                              "spacing": 0.9, "scale": 1.0, "stroke": 0.022,
                              "data": base64.b64encode(open(path, "rb").read()).decode()})
    elif a in ("--only", "--exclude"):
        if not prof["fonts"]: sys.exit(f"{a} must come after a --font")
        prof["fonts"][-1][a[2:]] = nxt()
    elif a in ("--spacing", "--scale", "--stroke"):
        if not prof["fonts"]: sys.exit(f"{a} must come after a --font")
        prof["fonts"][-1][a[2:]] = float(nxt())
    elif a == "--name": prof["name"] = nxt()
    elif a == "--author": prof["author"] = nxt()
    elif a == "--out": out = nxt()
    elif a == "--layout": prof["layout"] = json.load(open(nxt(), encoding="utf-8"))
    elif a == "--prompt": prof["prompt"] = open(nxt(), encoding="utf-8").read().strip() + "\n\n"
    elif a == "--guide": prof["guide"] = open(nxt(), encoding="utf-8").read()
    elif a == "--nameblock": prof["defaults"]["nameblock"] = nxt().replace("\\n", "\n")
    elif a == "--hand": prof["handDrawn"] = nxt()
    elif a == "--ink": prof["defaults"]["bodyInk"] = nxt()
    elif a == "--headink": prof["defaults"]["headInk"] = nxt()
    else: sys.exit(f"unknown option {a}")
    i += 1
if not prof["name"] or not out: sys.exit("--name and --out are required")
# several main pen/marker fonts = sets of the same hand: mix them by default
for role in ("body", "marker"):
    main = [f for f in prof["fonts"] if f["role"] == role and not f.get("only")]
    if len(main) > 3: sys.exit(f"LazyPen keeps up to 3 {role} fonts (fonts with --only don't count)")
    if len(main) > 1: prof.setdefault("use", {})[role] = {"all": True}
json.dump(prof, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"wrote {out}: {len(prof['fonts'])} font(s), layout keys: {list(prof['layout'])}")

# ---- check the result, so problems are found here and not by the student ----
problems = []
pens = [f for f in prof["fonts"] if f["role"] == "body"]
if not [f for f in pens if not f.get("only")]:
    problems.append("no pen font (--font body)")
else:
    try:
        import io
        from fontTools.ttLib import TTFont
        need = set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789")
        have = set()
        for f in pens:
            chars = {chr(c) for c in TTFont(io.BytesIO(base64.b64decode(f["data"]))).getBestCmap()}
            if f.get("only"): chars &= set(f["only"])
            have |= chars - set(f.get("exclude", ""))
        if need - have: problems.append("missing characters: " + " ".join(sorted(need - have)))
    except ImportError:
        print("(install fonttools to check for missing letters)")
if prof.get("prompt") and not all(k in prof["prompt"] for k in ("TITLE:", "##", "[[")):
    problems.append("the prompt lost LazyPen markup rules; start from claude/prompt-template.md")
for p in problems: print("CHECK:", p)
if not problems: print("OK")
