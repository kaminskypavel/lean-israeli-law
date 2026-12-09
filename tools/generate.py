"""Turn the Open Law Book (data/raw/laws.jsonl) into Lean values and fault lists.

For each law it reads, in document order, the Open Law Book templates that
make anchors and references:

  {{ח:סעיף|N|...}}        section N, anchor "סעיף N"
  {{ח:סעיף*|...|עוגן=A}}  an unnumbered item, anchor A (none without עוגן)
  {{ח:קטעK|A|...}}        a part, chapter, sign or schedule heading, anchor A
  any template with עוגן=A  anchor A
  id="A" (table rows, spans)  anchor A
  {{ח:פנימי|A|...}}       a reference to anchor A of this law
  {{ח:חיצוני|LAW#A|...}}  a reference to another page, optionally to its anchor A

Outputs:
  IlLaw/Index.lean        the corpus key index (law titles)
  Gen/LawsNN.lean         one Law value per law, with its internal and external
                          faults stated and proved by `decide`
  Gen/CrossNN.lean        per law, references to a numbered anchor of another law,
                          stated and proved against that law's own anchors
  Gen.lean                imports every shard
  results/*.csv, results/summary.json
"""
import collections
import csv
import html
import json
import os
import re
import sys

CHUNK = 400            # list elements per Lean definition
SHARD_WEIGHT = 6000    # anchors + references per Laws shard
CROSS_WEIGHT = 4000    # cross references per Cross shard
ID_ATTR = re.compile(r"""\bid\s*=\s*(?:"([^"]+)"|'([^']+)')""")
INTERWIKI = re.compile(r"^(w|ויקיפדיה|wikt|ויקימילון|s|ויקיטקסט|en|ar|d|commons|קטגוריה|category|קובץ|file|תמונה|image):", re.I)


# ---------------------------------------------------------------- parsing

def templates(text):
    """Yield (name, positional params, named params) for every {{ח:...}} in order,
    nested ones included (each occurrence is parsed on its own)."""
    i = 0
    while True:
        i = text.find("{{ח:", i)
        if i < 0:
            return
        j, depth, parts, cur = i + 2, 1, [], []
        while j < len(text) and depth:
            if text.startswith("{{", j):
                depth += 1
                cur.append("{{")
                j += 2
            elif text.startswith("}}", j):
                depth -= 1
                if depth:
                    cur.append("}}")
                j += 2
            elif text[j] == "|" and depth == 1:
                parts.append("".join(cur))
                cur = []
                j += 1
            else:
                cur.append(text[j])
                j += 1
        parts.append("".join(cur))
        name = parts[0][2:].strip()  # drop "ח:"
        pos, named = [], {}
        for p in parts[1:]:
            k, eq, v = p.partition("=")
            if eq and re.fullmatch(r"[\w֐-׿ ]+", k.strip()):
                named[k.strip()] = v.strip()
            else:
                pos.append(p.strip())
        yield name, pos, named
        i += 4


def norm(anchor):
    """Anchor or title as the wiki compares it: entities decoded, underscores are
    spaces, whitespace collapsed."""
    return re.sub(r"\s+", " ", html.unescape(anchor).replace("_", " ")).strip()


def base(anchor):
    """A reference to a subsection, "סעיף 5(ב)", points at section 5."""
    return norm(re.sub(r"\(.*$", "", anchor))


def parse(wikitext):
    """Anchors (in order, first occurrence) and references of one law."""
    anchors, seen = [], set()
    internal, external = [], []
    site = "פתיח"

    def add(a):
        a = norm(a)
        if a and a not in seen:
            seen.add(a)
            anchors.append(a)
        return a

    for m in ID_ATTR.finditer(wikitext):
        add(m.group(1) or m.group(2))
    for name, pos, named in templates(wikitext):
        if name == "סעיף" and pos:
            site = add(f"סעיף {pos[0]}") or site
        elif name.startswith("קטע") and pos and pos[0]:
            site = add(pos[0]) or site
        if "עוגן" in named:
            a = add(named["עוגן"])
            if name == "סעיף*" and a:
                site = a
        if name == "פנימי" and pos:
            internal.append((site, pos[0]))
        elif name == "חיצוני" and pos:
            external.append((site, pos[0]))
    return anchors, internal, external


def title_of(wikitext, fallback):
    for name, pos, _ in templates(wikitext):
        if name == "כותרת" and pos:
            return re.sub(r"\{\{[^{}]*\}\}|\[\[|\]\]|'''", "", pos[0]).strip()
    return fallback


# ---------------------------------------------------------------- Lean output

def lit(s):
    return json.dumps(s, ensure_ascii=False)


def lean_list(items, render):
    return "[" + ", ".join(render(x) for x in items) + "]"


def chunked_defs(name, typ, items, render):
    """Definitions of at most CHUNK elements; returns (definition text, expression)."""
    if not items:
        return "", "[]"
    defs, names = [], []
    for k in range(0, len(items), CHUNK):
        n = f"{name}_{k // CHUNK}"
        names.append(n)
        defs.append(f"def {n} : {typ} := {lean_list(items[k:k + CHUNK], render)}\n")
    return "".join(defs), " ++ ".join(names)


def pair(p):
    return f"({lit(p[0])}, {lit(p[1])})"


def ref3(r):
    return f"({lit(r[0])}, {lit(r[1])}, {r[2]})"


HEADER = """-- Generated by tools/generate.py from the Open Law Book. Do not edit by hand.
{imports}
set_option maxRecDepth 100000
set_option maxHeartbeats 0

namespace IlLaw.Gen
open IlLaw

"""


def main():
    laws = [json.loads(l) for l in open("data/raw/laws.jsonl")]
    all_titles = set(open("data/raw/titles.txt").read().split("\n"))

    # Key index: each law's page title, and the names that redirect to it.
    keys = sorted(l["title"] for l in laws)
    key_pos = {k: i for i, k in enumerate(keys)}
    resolve = {l["title"]: (l["title"], "") for l in laws}
    for l in laws:
        for r in l["redirects"]:
            name, _, anchor = r.partition("\t")
            resolve.setdefault(norm(name), (l["title"], anchor))

    parsed = {}
    for l in laws:
        anchors, internal, external = parse(l["wikitext"])
        parsed[l["title"]] = (l, anchors, internal, external)
    anchor_pos = {t: {a: i for i, a in enumerate(p[1])} for t, p in parsed.items()}
    ident = {l["title"]: f"law_{l['pageid']}" for l in laws}

    rows_int, rows_ext, rows_cross, rows_url = [], [], [], []
    stats = collections.Counter()
    out = {}  # title -> dict of Lean-ready data
    for title, (l, anchors, internal, external) in parsed.items():
        apos = anchor_pos[title]
        int_refs, int_faults = [], []
        for site, target in internal:
            a = base(target.lstrip("#"))
            p = apos.get(a, len(anchors))
            int_refs.append((site, a, p))
            stats["internal"] += 1
            if p == len(anchors):
                int_faults.append((site, a))
                rows_int.append([title, site, target])
        ext_refs, ext_faults, cross = [], [], []
        for site, target in external:
            t = target.strip()
            if re.match(r"^(https?:|mailto:|//)", t) or INTERWIKI.match(t):
                stats["url_or_interwiki"] += 1
                rows_url.append([title, site, t])
                continue
            law, _, anchor = t.partition("#")
            law = norm(law)
            if not law:  # "#סעיף 5" written as external: a reference to this law
                a = base(anchor)
                p = apos.get(a, len(anchors))
                int_refs.append((site, a, p))
                stats["internal"] += 1
                if p == len(anchors):
                    int_faults.append((site, a))
                    rows_int.append([title, site, target])
                continue
            stats["external"] += 1
            hit = resolve.get(law)
            if hit is None:
                ext_refs.append((site, law, len(keys)))
                ext_faults.append((site, law))
                kind = "page-outside-open-law-book" if law in all_titles else "no-such-page"
                rows_ext.append([title, site, law, kind])
                stats[f"external_{kind}"] += 1
                continue
            target_title, red_anchor = hit
            ext_refs.append((site, target_title, key_pos[target_title]))
            anchor = anchor or red_anchor
            if anchor:
                a = base(anchor)
                tpos = anchor_pos[target_title]
                p = tpos.get(a, len(tpos))
                cross.append((site, target_title, a, p))
                stats["cross"] += 1
                if p == len(tpos):
                    rows_cross.append([title, site, target_title, anchor])
        out[title] = dict(law=l, anchors=anchors, int_refs=int_refs, int_faults=int_faults,
                          ext_refs=ext_refs, ext_faults=ext_faults, cross=cross)
    stats["laws"] = len(laws)
    stats["anchors"] = sum(len(o["anchors"]) for o in out.values())
    stats["internal_faults"] = len(rows_int)
    stats["external_faults"] = len(rows_ext)
    stats["cross_faults"] = len(rows_cross)

    write_gen_root(write_lean(laws, keys, out, ident))
    os.makedirs("results", exist_ok=True)
    for name, header, rows in [
        ("faults-internal.csv", ["law", "site", "cited_anchor"], rows_int),
        ("faults-external.csv", ["law", "site", "cited_page", "kind"], rows_ext),
        ("faults-cross.csv", ["law", "site", "cited_law", "cited_anchor"], rows_cross),
        ("url-and-interwiki-refs.csv", ["law", "site", "target"], rows_url),
    ]:
        with open(f"results/{name}", "w", newline="") as f:
            w = csv.writer(f)
            w.writerow(header)
            w.writerows(rows)
    json.dump(dict(sorted(stats.items())), open("results/summary.json", "w"), ensure_ascii=False, indent=2)
    print(json.dumps(dict(sorted(stats.items())), ensure_ascii=False))


def write_lean(laws, keys, out, ident):
    os.makedirs("Gen", exist_ok=True)
    for f in os.listdir("Gen"):
        if f.endswith(".lean"):
            os.remove(os.path.join("Gen", f))

    d, expr = chunked_defs("keysPart", "List String", keys, lit)
    with open("IlLaw/Index.lean", "w") as f:
        f.write("-- Generated by tools/generate.py. Do not edit by hand.\n"
                "/-! The corpus key index: the page title of every law in the Open Law Book. -/\n"
                "namespace IlLaw\n\n" + d + f"\ndef keys : List String := {expr}\n\nend IlLaw\n")

    # Laws shards, by weight.
    shard_of, shards, cur, w = {}, [], [], 0
    for l in laws:
        o = out[l["title"]]
        cur.append(l["title"])
        w += len(o["anchors"]) + len(o["int_refs"]) + len(o["ext_refs"])
        if w >= SHARD_WEIGHT:
            shards.append(cur)
            cur, w = [], 0
    if cur:
        shards.append(cur)
    modules = []
    for n, titles in enumerate(shards):
        mod = f"Laws{n:03d}"
        modules.append(mod)
        body = []
        for t in titles:
            shard_of[t] = mod
            o, i = out[t], ident[t]
            parts = []
            for suffix, typ, items, render in [
                ("anchors", "List String", o["anchors"], lit),
                ("int", "List (String × String × Nat)", o["int_refs"], ref3),
                ("ext", "List (String × String × Nat)", o["ext_refs"], ref3),
            ]:
                dd, e = chunked_defs(f"{i}_{suffix}", typ, items, render)
                body.append(dd)
                parts.append(e)
            body.append(
                f"/-- {o['law']['title']} (revision {o['law']['revid']}) -/\n"
                f"def {i} : Law := {{ key := {lit(t)}, title := {lit(title_of(o['law']['wikitext'], t))}, "
                f"anchors := {parts[0]}, internalRefs := {parts[1]}, externalRefs := {parts[2]} }}\n"
                f"theorem {i}_internal : internalFaults {i} = {lean_list(o['int_faults'], pair)} := by decide +kernel\n"
                f"theorem {i}_external : externalFaults keys {i} = {lean_list(o['ext_faults'], pair)} := by decide +kernel\n\n")
        with open(f"Gen/{mod}.lean", "w") as f:
            f.write(HEADER.format(imports="import IlLaw.Basic\nimport IlLaw.Index") + "".join(body) + "end IlLaw.Gen\n")

    # Cross shards: each law's references to anchors of other laws.
    cross_laws = [l["title"] for l in laws if out[l["title"]]["cross"]]
    groups, cur, w = [], [], 0
    for t in cross_laws:
        cur.append(t)
        w += len(out[t]["cross"])
        if w >= CROSS_WEIGHT:
            groups.append(cur)
            cur, w = [], 0
    if cur:
        groups.append(cur)
    for n, titles in enumerate(groups):
        mod = f"Cross{n:03d}"
        modules.append(mod)
        deps = sorted({shard_of[t] for t in titles} | {shard_of[c[1]] for t in titles for c in out[t]["cross"]})
        body = []
        for t in titles:
            o, i = out[t], ident[t]
            refs = [(c[0], ident[c[1]], c[2], c[3]) for c in o["cross"]]
            faults = [(c[0], c[1], c[2]) for c in o["cross"] if c[3] == len(out[c[1]]["anchors"])]
            dd, e = chunked_defs(f"{i}_cross", "List CrossRef", refs,
                                 lambda r: f"({lit(r[0])}, {r[1]}, {lit(r[2])}, {r[3]})")
            body.append(dd)
            body.append(f"theorem {i}_cross_faults : crossFaults ({e}) = "
                        f"{lean_list(faults, lambda x: f'({lit(x[0])}, {lit(x[1])}, {lit(x[2])})')} := by decide +kernel\n\n")
        imports = "import IlLaw.Basic\n" + "".join(f"import Gen.{m}\n" for m in deps)
        with open(f"Gen/{mod}.lean", "w") as f:
            f.write(HEADER.format(imports=imports) + "".join(body) + "end IlLaw.Gen\n")

    return modules


def write_gen_root(modules):
    with open("Gen.lean", "w") as f:
        f.write("-- Generated by tools/generate.py. Do not edit by hand.\n" + "".join(f"import Gen.{m}\n" for m in modules))


if __name__ == "__main__":
    sys.exit(main())
