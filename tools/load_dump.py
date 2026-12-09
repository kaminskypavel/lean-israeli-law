"""Extract the Open Law Book from a Hebrew Wikisource dump.

Input: .cache/hewikisource-pages-articles.xml.bz2
  (https://dumps.wikimedia.org/hewikisource/latest/hewikisource-latest-pages-articles.xml.bz2)
Output:
  data/raw/laws.jsonl   every main-namespace page whose text opens with {{ח:התחלה}}:
                        {pageid, title, revid, timestamp, redirects, wikitext} (gitignored)
  data/raw/titles.txt   every main-namespace title in the dump, for classifying
                        references to pages outside the Open Law Book (gitignored)
  data/manifest.csv     pageid, revid, timestamp, title of each law (committed)
"""
import bz2
import csv
import json
import os
import sys
import xml.etree.ElementTree as ET

SRC = sys.argv[1] if len(sys.argv) > 1 else ".cache/hewikisource-pages-articles.xml.bz2"
MARK = "{{ח:התחלה}}"


def main():
    laws, titles, redirects = [], [], {}
    ns = ""
    with bz2.open(SRC, "rb") as f:
        for _, el in ET.iterparse(f, events=("end",)):
            tag = el.tag.rsplit("}", 1)[-1]
            if not ns and el.tag.startswith("{"):
                ns = el.tag.split("}")[0] + "}"
            if tag != "page":
                continue
            if el.findtext(f"{ns}ns") == "0":
                title = el.findtext(f"{ns}title")
                titles.append(title)
                red = el.find(f"{ns}redirect")
                rev = el.find(f"{ns}revision")
                if red is not None:
                    redirects.setdefault(red.get("title"), []).append(title)
                elif rev is not None:
                    text = rev.findtext(f"{ns}text") or ""
                    if MARK in text:
                        laws.append({
                            "pageid": int(el.findtext(f"{ns}id")),
                            "title": title,
                            "revid": int(rev.findtext(f"{ns}id")),
                            "timestamp": rev.findtext(f"{ns}timestamp"),
                            "redirects": [],
                            "wikitext": text,
                        })
            el.clear()

    # A redirect may target "law#anchor"; keep the anchor on the redirect name.
    by_title = {l["title"]: l for l in laws}
    for target, names in redirects.items():
        law_title, _, anchor = target.partition("#")
        if law_title in by_title:
            by_title[law_title]["redirects"] += [f"{n}\t{anchor}" if anchor else n for n in names]

    laws.sort(key=lambda l: l["pageid"])
    os.makedirs("data/raw", exist_ok=True)
    with open("data/raw/laws.jsonl", "w") as out:
        for l in laws:
            out.write(json.dumps(l, ensure_ascii=False) + "\n")
    with open("data/raw/titles.txt", "w") as out:
        out.write("\n".join(sorted(titles)) + "\n")
    with open("data/manifest.csv", "w", newline="") as out:
        w = csv.writer(out)
        w.writerow(["pageid", "revid", "timestamp", "title"])
        for l in laws:
            w.writerow([l["pageid"], l["revid"], l["timestamp"], l["title"]])
    print(f"{len(laws)} laws, {sum(len(l['redirects']) for l in laws)} redirects to them, {len(titles)} main-namespace titles")


if __name__ == "__main__":
    main()
