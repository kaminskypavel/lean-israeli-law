<p align="center"><img src="docs/assets/hero.webp" alt="Israeli law in Lean" width="720"></p>

# Israeli law in Lean

Israel's consolidated law book, the Open Law Book (ספר החוקים הפתוח) of Hebrew Wikisource, as Lean 4 values:
<!-- laws --> 6,204 laws and regulations, each with its text, its defined terms and its amendment notes, and
kernel-checked proofs of which of its references resolve. It follows lean-us-law and lean-canadian-law: the law
as data, checked by the Lean kernel. For the law's history over time, see
[lexifina/global-law](https://github.com/lexifina/global-law): the world's law in git, one commit per law taking
effect, with an Israel corpus built from the same Wikisource text.

> **Not the official text of Israeli law, and not legal advice.** The official text is the one published in
> Reshumot (רשומות). This is the Wikisource text as of 2026-12-01, checked by machine only.

## What the kernel checks

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/pipeline-dark.svg">
  <img src="docs/assets/pipeline-light.svg" alt="Wikisource dump to generate.py to Lean kernel to results" width="724">
</picture>

Every law is one Lean file, `Book/L<page id>.lean`. It holds the law as a value and states its faults as
theorems that the kernel proves with `decide +kernel`. From the Income Tax Ordinance:

```lean
theorem law_8989_internal : internalFaults law_8989 = [
    ("סעיף 187", "סעיף 59א")
  ] := by decide +kernel
```

Section 187 cites a section 59א that the Wikisource text does not have. If anyone edits the list, or the law,
the proof fails. Every count below is the length of such proved lists, and every fault in them is proved absent,
not just misplaced: the kernel searches the law's whole anchor list, and a cited law name must sort between two
neighbors of the corpus key index, whose order is itself proved (`keys_sorted` in `Book/Index.lean`).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/faults-dark.svg">
  <img src="docs/assets/faults-light.svg" alt="Faults by kind" width="724">
</picture>

| Check | Checked | Not found | List |
|---|--:|--:|---|
| A reference to an anchor of the same law (`{{ח:פנימי}}`) | <!-- internal --> 141,229 | <!-- internal_faults --> 450 | [faults-internal.csv](results/faults-internal.csv) |
| A reference to another law (`{{ח:חיצוני}}`) | <!-- external --> 123,617 | <!-- external_faults --> 617 | [faults-external.csv](results/faults-external.csv) |
| A reference to a section of another law | <!-- cross --> 68,830 | <!-- cross_faults --> 279 | [faults-cross.csv](results/faults-cross.csv) |
| A definition borrowed from another law ("כהגדרתו בחוק...") | <!-- borrowed --> 11,931 | <!-- borrowed_faults --> 4,252 | [faults-borrowed.csv](results/faults-borrowed.csv) |

These are faults in the Wikisource text, not claims that a law is wrong. A broken reference can be a slip in the
wiki markup, a page Wikisource does not have yet, or an error in the law itself; telling them apart needs Reshumot.
A borrowed definition "not found in the cited law's definitions" is not always an error either: the cited law may
define the term inline in a later section, or only use it without defining it, or the term may be missing from the
Wikisource text.

## Browse the law book

[`Book/README.md`](Book/README.md) lists every law by title, one page per letter. A law file reads top to bottom:
its provisions in order, one per line, as `⟨kind, anchor, number, heading, amendment note, text⟩`,

```lean
⟨.clause, "סעיף 1", "1", "חופש מידע", "", "לכל אזרח ישראלי או תושב הזכות לקבל מידע מרשות ציבורית בהתאם להוראות חוק זה."⟩,
```

then its defined terms, its Reshumot publication records, its anchors and its references (see the
[Freedom of Information Law](Book/L279.lean)). The types and the checks are in
[`IlLaw/Basic.lean`](IlLaw/Basic.lean), with small worked examples in [`IlLaw/Examples.lean`](IlLaw/Examples.lean).
In all: <!-- provisions --> 196,119 provisions, <!-- definitions --> 73,129 defined terms and
<!-- publications --> 51,744 publication records.

## How it reads the wiki markup

| Wiki markup | In Lean |
|---|---|
| `{{ח:סעיף\|N\|heading\|amendment}}` | a `clause` provision, anchor `סעיף N` |
| `{{ח:סעיף*\|...\|עוגן=A}}` | a `clause` provision (an item), anchor `A` |
| `{{ח:קטעK\|A\|heading}}` | a `division`: part, chapter, sign or schedule, anchor `A` |
| `<tr id="A">` | a `row` provision, its cells joined by `\|` |
| `{{ח:חתימות}}` | the `signatures` provision |
| `{{ח:ת}}`, `{{ח:תת\|(א)}}`, ... | one line of text, with its label |
| `{{ח:ת\|סוג=הגדרה}} ”T“ – ...` | a defined term `T`, with the section that defines it |
| `(להלן – T)`, `(בחוק זה – T)` | a defined term `T` |
| `{{ח:פנימי\|A\|text}}` | the text; a reference to anchor `A` of this law |
| `{{ח:חיצוני\|LAW#A\|text}}` | the text; a reference to `LAW`, and to its anchor `A` |
| `כהגדרתו ב{{ח:חיצוני\|LAW}}` in a definition | a borrowed definition, checked against `LAW`'s terms |
| `{{ח:הערה\|text}}` | `[text]`, inline |
| `{{ח:תיבה\|citation\|label\|url}}` | a publication record of the law |

A word check runs over every law: every word a reader sees on the Wikisource page must appear in the Lean text.
All 6,204 laws pass it.

## Rebuild

The generated files are committed, so nothing below is needed to read or check the law book. To regenerate it
from the dump (Python 3, no packages):

```sh
mkdir -p .cache
curl -L -o .cache/hewikisource-pages-articles.xml.bz2 \
  https://dumps.wikimedia.org/hewikisource/20261201/hewikisource-20261201-pages-articles.xml.bz2
python3 tools/load_dump.py        # checks sha1 eba4d4c32f4cc1a87ecd2d63ff19add65305aa94
python3 tools/generate.py         # writes Book/ and results/
python3 tools/readme_assets.py    # redraws the charts above
python3 -m unittest discover -s tests
```

To check it with Lean ([elan](https://github.com/leanprover/elan) installs the toolchain named in `lean-toolchain`):

```sh
lake build IlLaw                              # the types and the examples, in seconds
python3 tools/build_serial.py Book.L279       # one law and what it imports
python3 tools/build_serial.py --all           # the whole book, one module at a time
```

CI builds the whole book on every push ([`.github/workflows/build.yml`](.github/workflows/build.yml)).
`tools/build_serial.py` builds one module at a time on purpose: a bare `lake build Book` runs one Lean process
per core, each taking up to 1.8 GB.

## Limits

- **Structure and text, not meaning.** The book knows which provision cites which, and which term is defined
  where. It does not know what a provision requires, permits or computes.
- **The Wikisource text.** Tables are kept as rows of cells, formulas as their TeX source; images are left out.
- **One snapshot.** The dump of 2026-12-01; each law file names its Wikisource revision.
- **Checked by machine only.** No lawyer has reviewed it.

## License

The code is licensed under [Apache-2.0](LICENSE). The law text and every generated file (`Book/`, `results/`,
`data/manifest.csv`) are licensed under CC BY-SA 4.0, credited to the contributors of Hebrew Wikisource; see
[LICENSE-DATA.md](LICENSE-DATA.md).
