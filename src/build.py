#!/usr/bin/env python3
"""Assemble LazyPen.html (and index.html for GitHub Pages) from the files in src/.
   python3 src/build.py [REPO_URL]"""
import base64, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
VERSION = open(os.path.join(HERE, "VERSION")).read().strip()
REPO = sys.argv[1] if len(sys.argv) > 1 else "https://github.com/aIi-raza/LazyPen"
rd = lambda p: open(os.path.join(HERE, p), encoding="utf-8").read()
b64 = lambda p: base64.b64encode(open(os.path.join(HERE, p), "rb").read()).decode()
safe = lambda s: s.replace("</script", "<\\/script")
t = rd("shell.html")
parts = {
    "__GREEK__": b64("fonts/playpen-sans-greek-400-normal.woff2"),
    "__PATRICK__": b64("fonts/patrick-hand-latin-400-normal.woff2"),
    "__SAMPLE__": safe(rd("sample.txt")),
    "__PROMPT__": safe(rd("llm_prompt.txt").strip() + "\n\n"),
    "__GUIDE__": safe(rd("guide.txt")),
    "__GEIST__": b64("fonts/geist-latin-wght-normal.woff2"),
    "__GEISTMONO__": b64("fonts/geist-mono-latin-wght-normal.woff2"),
    "__ICONS__": rd("icons.svg"),
    "__DIAGRAMS__": rd("diagrams.js"),
    "__ENGINE__": rd("engine.js"),
    "__PROFILEJS__": rd("profile.js").replace("__REPO__", REPO).replace("__VERSION__", VERSION),
    "__JSPDF__": safe(rd("vendor/jspdf.umd.min.js")),
    "__JSZIP__": safe(rd("vendor/jszip.min.js")),
}
for k, v in parts.items():  # each placeholder appears once; replace in order so inserted code is never re-scanned
    assert t.count(k) == 1, (k, t.count(k)); i = t.index(k); t = t[:i] + v + t[i + len(k):]
for name in ("LazyPen.html", "index.html"):
    open(os.path.join(ROOT, name), "w", encoding="utf-8").write(t)
import json
json.dump({"version": VERSION, "notes": open(os.path.join(HERE, "NOTES")).read().strip() if os.path.exists(os.path.join(HERE, "NOTES")) else ""}, open(os.path.join(ROOT, "version.json"), "w"))
print(f"built LazyPen {VERSION}: LazyPen.html and index.html ({len(t)//1024} KB)")
