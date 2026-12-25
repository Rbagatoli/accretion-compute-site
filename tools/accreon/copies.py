"""Accreon copies of the two kinds of files that have our name drawn into them:

  sizings/*.pdf              -> tools/accreon/sizings/        the logo at the top and our name, web address and email address in the text
  assets/og-image.png, og/   -> tools/accreon/assets/         the wordmark in the share images

Nothing else changes: every other line, number, picture and position stays exactly as it is in the published file.
The logos come from the SVG files in assets/logos (printed once to letterhead-*.pdf and card-wordmark.png), never typed.

Run after a sizing sheet or a guide's share image is added or changed (needs PyMuPDF and Pillow):
  python tools/accreon/copies.py                        makes what is new or changed, removes what was taken down
  python tools/accreon/copies.py camelot-landfill-tx    makes this one again
  python tools/accreon/copies.py --check                only says what is out of date
made-from.json remembers which published file each copy was made from, so build.mjs can stop when one is out of date.
"""
import glob, hashlib, json, os, re, subprocess, sys
import fitz
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
BOOK = os.path.join(HERE, "made-from.json")
LOGO = {"horizontal": 1355 / 300, "wordmark": 1233.9 / 122}      # width / height of the new files
OLD = {"horizontal": 1430 / 300, "wordmark": 1320 / 122}
KNOWN = ("Accretion Compute", "accretioncompute", "ACCRETIONCOMPUTE")
NAME = re.compile(r"accretion", re.I)
num = r"-?[\d.]+"
RUN = re.compile(rf"BT\n/(F\d+) ({num}) Tf\n({num}) ({num}) ({num}) ({num}) ({num}) ({num}) Tm\n(.*?)\nET", re.S)
STEP = re.compile(rf"(?:({num}) 0 Td )?<((?:[0-9A-Fa-f]{{2}})+)> Tj")      # one step: how far to move, then one letter (rarely two)
sha = lambda p: hashlib.sha256(open(p, "rb").read()).hexdigest()[:16]


def q_block(c, i):
    """the end of the q ... Q block that starts at i"""
    depth = 0
    for m in re.finditer(r"(?m)^(q|Q)$", c[i:]):
        depth += 1 if m.group(1) == "q" else -1
        if depth == 0:
            return i + m.end()
    raise ValueError("q without Q")


def codes(doc, xref):
    """glyph code -> letter, from the font's own ToUnicode table"""
    _, v = doc.xref_get_key(xref, "ToUnicode")
    if v == "null": return {}
    cmap = doc.xref_stream(int(v.split()[0])).decode("latin1"); out = {}
    u = lambda h: bytes.fromhex(h).decode("utf-16-be")
    for part in re.findall(r"beginbfchar(.*?)endbfchar", cmap, re.S):
        for a, b in re.findall(r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>", part): out[int(a, 16)] = u(b)
    for part in re.findall(r"beginbfrange(.*?)endbfrange", cmap, re.S):
        for a, b, d in re.findall(r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>", part):
            for k in range(int(a, 16), int(b, 16) + 1): out[k] = chr(int(d, 16) + k - int(a, 16))
        for a, b, d in re.findall(r"<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*\[(.*?)\]", part, re.S):
            for k, h in zip(range(int(a, 16), int(b, 16) + 1), re.findall(r"<([0-9A-Fa-f]+)>", d)): out[k] = u(h)
    return out


def relabel(doc, page, c):
    """drops the t and the i of accre(ti)on in every text run that names us, and moves lines that end at a right edge"""
    fonts = {f[4]: f[0] for f in page.get_fonts(full=True)}; maps = {}; done = []; out = []; at = 0; runs = list(RUN.finditer(c))
    if len(runs) != len(re.findall(r"(?m)^BT$", c)): raise ValueError("a text run is written in a way this script does not know")
    for m in runs:
        f = m.group(1); maps.setdefault(f, codes(doc, fonts[f])); ks = [STEP.fullmatch(x) for x in m.group(9).split("\n")]
        if doc.xref_get_key(fonts[f], "Subtype")[1] == "/Type0" or not all(ks):      # another font coding (two bytes a letter): it must not name us
            hx = re.findall(r"<([0-9A-Fa-f]+)> Tj", m.group(9))
            for n in (4, 2):
                if NAME.search("".join(maps[f].get(int(h[i:i + n], 16), "?") for h in hx for i in range(0, len(h), n))): raise ValueError("our name is in a run this script cannot edit")
            continue
        g = [[float(k.group(1) or 0), k.group(2)] for k in ks]; t = ""; step = {}      # step: letter number -> its step
        for n, (_, h) in enumerate(g):
            for i in range(0, len(h), 2): step[len(t)] = n if len(h) == 2 else None; t += (maps[f].get(int(h[i:i + 2], 16)) or "?")[0]
        spots = [k.start() for a in KNOWN for k in re.finditer(a, t)]
        if len(spots) != len(NAME.findall(t)): raise ValueError("our name is written in a new way: " + t)
        if not spots: continue
        lost = 0.0; new = [x[:] for x in g]
        for k in sorted(spots, reverse=True):
            i = step[k + 5]                               # accre | ti | on
            if i is None or [step[k + j] for j in (4, 5, 6, 7)] != [i - 1, i, i + 1, i + 2]: raise ValueError("joined letters inside our name: " + t)
            lost += new[i + 1][0] + new[i + 2][0]; new[i + 2][0] = new[i][0]; del new[i:i + 2]
        # which end of the line stays put
        left = t.startswith("Talk to us") or t.endswith("SITE-MODEL?") or "Example sizing by" in t
        right = t.startswith(("ACCRETIONCOMPUTE.COM/S", "accretioncompute.com/s", "contact@accretioncompute.com")) and not left
        if left == right: raise ValueError("cannot tell which end of this line stays: " + t)
        x = float(m.group(7)) + (lost * float(m.group(3)) if right else 0)
        body = "\n".join((f"{d:.7g} 0 Td " if i else "") + f"<{cc}> Tj" for i, (d, cc) in enumerate(new))
        out.append(c[at:m.start()]); at = m.end()
        out.append(f"BT\n/{f} {m.group(2)} Tf\n{m.group(3)} {m.group(4)} {m.group(5)} {m.group(6)} {x:.8g} {m.group(8)} Tm\n{body}\nET")
        done.append((t, "right end stays" if right else "left end stays"))
    out.append(c[at:]); return "".join(out), done


def sheet(src, dst):
    doc = fitz.open(src); page = doc[0]; xr = page.get_contents()
    if len(doc) != 1 or len(xr) != 1: raise ValueError("not a one-page sheet")
    c = doc.xref_stream(xr[0]).decode("latin1")
    head = re.match(rf"({num}) 0 0 ({num}) 0 ({num}) cm\n", c); k = float(head.group(1))
    if abs(float(head.group(2)) + k) > 1e-6 or abs(float(head.group(3)) - page.rect.height) > 0.01: raise ValueError("unknown page scale")
    # the logo: the first clipped block near the top left whose shape is that of the old logo file
    for m in re.finditer(rf"(?m)^q\n({num}) ({num}) ({num}) ({num}) re\nW\* n\n", c):
        x, y, w, h = map(float, m.groups()); kind = next((n for n, r in OLD.items() if abs(w / h - r) < 0.12 and y < 260), None)
        if kind: break
    else: raise ValueError("no logo block found")
    end = q_block(c, m.start()); block = c[m.start():end]
    if " Tj" in block or " Do" not in block: raise ValueError("the logo block is not only the logo")
    c = c[:m.start()] + c[end + 1:]                       # out goes the old logo, whole
    c, lines = relabel(doc, page, c)
    doc.update_stream(xr[0], c.encode("latin1"))
    r = fitz.Rect(x * k, y * k, x * k + h * k * LOGO[kind], (y + h) * k)
    with fitz.open(os.path.join(HERE, "assets", f"letterhead-{kind}.pdf")) as logo: page.show_pdf_page(r, logo, 0)
    doc.save(dst, garbage=4, deflate=True); doc.close()
    with fitz.open(dst) as d:
        if len(d) != 1 or NAME.search("".join(d[0].get_text().split())): raise ValueError("the old name can still be read on the new sheet")
    return kind, tuple(round(v, 1) for v in r), lines


def card(src, dst):
    """a guide's share image: the wordmark sits on plain white at the bottom left"""
    box = (66, 545, 400, 585); im = Image.open(src).convert("RGB")
    if im.size != (1200, 630): raise ValueError("not a 1200 x 630 share image")
    a = im.crop(box); w, h = a.size
    if any(a.crop(e).getextrema() != ((255, 255),) * 3 for e in ((0, 0, w, 1), (0, h - 1, w, h), (0, 0, 1, h), (w - 1, 0, w, h))): raise ValueError("something else sits where the wordmark goes")
    im.paste(Image.open(os.path.join(HERE, "assets", "card-wordmark.png")).convert("RGB"), box); im.save(dst, optimize=True)


def jobs():
    """published file -> (its Accreon copy, how it is made). Only files git knows: a draft lying in sizings/ must not slip into the public repo as a copy."""
    here = [f"{d}/{os.path.basename(p)}" for d, x in (("sizings", "pdf"), ("assets/og", "png")) for p in sorted(glob.glob(os.path.join(ROOT, *d.split("/"), "*." + x)))]
    try: known = set(subprocess.run(["git", "ls-files", "-z", "--", "sizings", "assets/og"], cwd=ROOT, capture_output=True, check=True).stdout.decode("utf-8").split("\0")) - {""}
    except (OSError, subprocess.CalledProcessError): known = set()
    new = [f for f in here if known and f not in known]
    if new: print(f"LEFT OUT, not in git yet: {len(new)} file(s), {', '.join(new[:5])}{' ...' if len(new) > 5 else ''}\n  To publish them on both addresses: git add them, then run this again. Without that their pages will be missing on accreoncompute.com.")
    return {f: (os.path.join(HERE, *f.split("/")), sheet if f.endswith(".pdf") else card) for f in here if f not in new}


if __name__ == "__main__":
    skip = sys.argv.index("--log") + 1 if "--log" in sys.argv else -1
    args = [a for i, a in enumerate(sys.argv) if i and i != skip and not a.startswith("-")]
    book = json.load(open(BOOK)) if os.path.exists(BOOK) else {}; J = jobs(); log = {}; bad = 0
    for d in ("sizings", "assets/og"): os.makedirs(os.path.join(HERE, d), exist_ok=True)
    name = lambda f: os.path.splitext(os.path.basename(f))[0]
    if [a for a in args if a not in map(name, J)]: sys.exit("not on the site: " + ", ".join(a for a in args if a not in map(name, J)))
    todo = [f for f in J if (name(f) in args if args else book.get(f) != sha(os.path.join(ROOT, f)) or not os.path.exists(J[f][0]))]
    gone = [f for f in book if f not in J and f != "assets/og-image.png"]
    if book.get("assets/og-image.png") not in (None, sha(os.path.join(ROOT, "assets/og-image.png"))): print("assets/og-image.png changed: its Accreon copy is made by hand, then put its new code in made-from.json"); bad += 1
    if "--check" in sys.argv:
        print(f"{len(J)} files, {len(todo)} to make, {len(gone)} no longer on the site"); [print("  ", f) for f in todo + gone]; sys.exit(1 if todo or gone or bad else 0)
    for f in todo:
        dst, how = J[f]
        try: log[f] = how(os.path.join(ROOT, f), dst); book[f] = sha(os.path.join(ROOT, f))
        except Exception as e:
            bad += 1; print("NOT MADE", f, "-", e)
            if os.path.exists(dst): os.remove(dst)
            book.pop(f, None)
    for f in gone:                                        # taken down on the main site: take the copy down too
        dst = os.path.join(HERE, f)
        if os.path.exists(dst): os.remove(dst)
        del book[f]
    with open(BOOK, "w", newline="\n") as h: json.dump(dict(sorted(book.items())), h, indent=0); h.write("\n")
    if skip > 0: json.dump(log, open(sys.argv[skip], "w"), indent=1)
    print(f"{len(todo)} to make, {bad} not made, {len(gone)} removed, {len(book)} in all"); sys.exit(1 if bad else 0)
