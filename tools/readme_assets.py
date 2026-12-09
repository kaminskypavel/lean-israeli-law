"""Write the README's SVG figures to docs/assets/, light and dark, from results/summary.json.

Every number comes from results/summary.json, which tools/generate.py writes
in the same pass that writes the Lean theorems, so the figures cannot drift
from the proofs. Colors are literal hex: GitHub shows these through <img>,
which applies no page CSS.

    python3 tools/readme_assets.py
"""
import html
import json
import os
import sys

OUT = "docs/assets"
W = 720
SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif"
MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, monospace"

# GitHub's own text and border colors per theme, plus the hero's indigo and vermilion.
# good / none / fault validated with the dataviz palette checker (adjacent pairs pass;
# gray is the neutral "no verdict" on purpose).
THEMES = {
    "light": dict(ink="#1f2328", mute="#59636e", line="#d1d9e0", node="#f6f8fa",
                  accent="#3b3486", accent_tint="#efeefb", fault="#d4502b", good="#1a7f37", none="#8c959f"),
    "dark": dict(ink="#e6edf3", mute="#9198a1", line="#3d444d", node="#151b23",
                 accent="#a9a3f5", accent_tint="#1d1a3a", fault="#e8643c", good="#3fb950", none="#6e7681"),
}


def e(s):
    return html.escape(str(s), quote=True)


def n(v):
    return f"{v:,}"


def svg(h, title, desc, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 {W + 4} {h + 4}" width="{W + 4}" height="{h + 4}" '
            f'role="img" aria-labelledby="t d" font-family="{SANS}">'
            f'<title id="t">{e(title)}</title><desc id="d">{e(desc)}</desc>{body}</svg>\n')


def text(x, y, s, size, fill, weight=400, anchor="start", family=None):
    fam = f' font-family="{family}"' if family else ""
    return (f'<text x="{x:.1f}" y="{y:.1f}" font-size="{size}" font-weight="{weight}" fill="{fill}" '
            f'text-anchor="{anchor}"{fam}>{s}</text>')


def tw(s, size):
    """Rough rendered width of sans text; good enough to lay out legend items."""
    return len(s) * size * 0.5


def pipeline(D, c):
    """Sources, generator, Lean kernel, fault lists."""
    nw, gap = 168, 16
    xs = [i * (nw + gap) for i in range(4)]
    out = [f'<defs><marker id="a" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">'
           f'<path d="M0 0 L8 4 L0 8 z" fill="{c["mute"]}"/></marker></defs>']

    def node(x, y, h, name, subs, focal=False, mono=False):
        fill, stroke = (c["accent_tint"], c["accent"]) if focal else (c["node"], c["line"])
        o = [f'<rect x="{x}" y="{y}" width="{nw}" height="{h}" rx="8" fill="{fill}" stroke="{stroke}" stroke-width="{1.5 if focal else 1}"/>']
        top = y + (h - 22 - 21 * len(subs)) / 2 + 17
        o.append(text(x + 14, top, e(name), 17, c["accent"] if focal else c["ink"], 600, family=MONO if mono else None))
        for i, (s, m) in enumerate(subs):
            o.append(text(x + 14, top + 25 + 21 * i, e(s), 14, c["mute"], family=MONO if m else None))
        return "".join(o)

    out.append(node(xs[0], 24, 96, "Wikisource", [(f"{n(D['laws'])} laws", False), ("2026-12-01 dump", False)]))
    out.append(node(xs[1], 24, 96, "generate.py", [(f"{n(D['provisions'])} provisions", False),
                                                     (f"{n(refs(D))} references", False)], mono=True))
    out.append(node(xs[2], 24, 96, "Lean kernel", [("one module per law", False), ("decide +kernel", True)], focal=True))
    out.append(node(xs[3], 24, 96, "results/", [(f"{n(ref_faults(D))} broken refs", False),
                                                  (f"{n(D['borrowed_faults'])} unmatched terms", False)], mono=True))
    for i in (0, 1, 2):
        out.append(f'<line x1="{xs[i] + nw}" y1="72" x2="{xs[i + 1] - 3}" y2="72" stroke="{c["mute"]}" stroke-width="1.5" marker-end="url(#a)"/>')
    return svg(124, "How the law book is checked",
               f"{n(D['laws'])} Wikisource laws go through generate.py ({n(D['provisions'])} provisions, "
               f"{n(refs(D))} references) into one Lean module per law; the Lean kernel proves, with decide +kernel, "
               f"the exact list of references that do not resolve ({n(ref_faults(D))}) and of borrowed "
               f"definitions not found in the cited law ({n(D['borrowed_faults'])}).",
               "".join(out))


def refs(D):
    return D["internal"] + D["external"] + D["cross"] + D["borrowed"]


def ref_faults(D):
    return D["internal_faults"] + D["external_faults"] + D["cross_faults"]


def faults(D, c):
    """Fault counts by kind, one shared scale."""
    rows = [
        ("Inside a law", "cites its own missing anchor", D["internal_faults"], f"of {n(D['internal'])} references", None, "fault"),
        ("Law to page", "cites a page not in the corpus", D["external_faults"], f"of {n(D['external'])} references",
         f"{n(D['external_no-such-page'])} to no page at all", "fault"),
        ("Law to section", "cites a section the law lacks", D["cross_faults"], f"of {n(D['cross'])} references", None, "fault"),
        ("Borrowed definition", "term not in the cited law's list", D["borrowed_faults"],
         f"of {n(D['borrowed'])} borrowed", "not always an error", "none"),
    ]
    x0, span, pitch = 236, 240, 66
    top = max(r[2] for r in rows)
    out = []
    for i, (name, note, v, of, extra, color) in enumerate(rows):
        y = i * pitch
        out.append(text(0, y + 19, e(name), 17, c["ink"], 600))
        out.append(text(0, y + 40, e(note), 14, c["mute"]))
        ln = max(span * v / top, 3)
        out.append(f'<rect x="{x0}" y="{y + 5}" width="{ln:.1f}" height="17" rx="3" fill="{c[color]}"/>')
        out.append(f'<text x="{x0 + ln + 10:.1f}" y="{y + 19}" font-size="17" fill="{c["ink"]}">'
                   f'<tspan font-weight="700">{n(v)}</tspan><tspan dx="6" font-size="14" fill="{c["mute"]}">{e(of)}</tspan></text>')
        if extra:
            out.append(text(x0 + ln + 10, y + 40, e(extra), 14, c["mute"]))
    out.append(f'<line x1="{x0}" y1="-2" x2="{x0}" y2="{len(rows) * pitch - 18}" stroke="{c["line"]}" stroke-width="1"/>')
    h = len(rows) * pitch - 16
    return svg(h, "References that do not resolve, by kind",
               "; ".join(f"{r[0]}: {n(r[2])} {r[3]}" for r in rows) + ".", "".join(out))


def main():
    D = json.load(open("results/summary.json"))
    os.makedirs(OUT, exist_ok=True)
    for theme, c in THEMES.items():
        for name, draw in (("pipeline", pipeline), ("faults", faults)):
            path = f"{OUT}/{name}-{theme}.svg"
            with open(path, "w") as f:
                f.write(draw(D, c))
            print(path)


if __name__ == "__main__":
    sys.exit(main())
