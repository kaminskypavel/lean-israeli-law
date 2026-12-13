<p align="center"><img src="assets/hero.webp" alt="Israeli law in Lean" width="720"></p>

# Israeli law in Lean

Israel's consolidated law book, the Open Law Book (ספר החוקים הפתוח) of Hebrew Wikisource, as Lean 4 values:
<!-- laws --> 6,204 laws and regulations, each with its text, its defined terms and its amendment notes, and
kernel-checked proofs of which of its references resolve: **264,846 references checked, 1,287 point nowhere
in the book.** It follows [lean-us-law](https://github.com/lexifina/lean-us-law) and
[lean-canadian-law](https://github.com/richardsondx/lean-canadian-law): the law as data, checked by the Lean kernel. For the law's history over time, see
[lexifina/global-law](https://github.com/lexifina/global-law): the world's law in git, one commit per law taking
effect, with an Israel corpus built from the same Wikisource text.

**Browse it in Hebrew: [lean-israeli-law.vercel.app](https://lean-israeli-law.vercel.app)**

> **Not the official text of Israeli law, and not legal advice.** The official text is the one published in
> Reshumot (רשומות). This is the Wikisource text as of 2026-12-01, checked by machine; a person has checked only [four faults](#checked-by-hand).

## What the kernel checks

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/pipeline-dark.svg">
  <img src="assets/pipeline-light.svg" alt="Wikisource dump to generate.py to Lean kernel to results" width="724">
</picture>

Every law is one Lean file, `src/Book/L<page id>.lean`. It holds the law as a value and states its faults as
theorems that the kernel proves with `decide +kernel`. From the Income Tax Ordinance:

```lean
theorem law_8989_internal : internalFaults law_8989 = [
    ("סעיף 187", "סעיף 59א")
  ] := by decide +kernel
```

Section 187 cites a section 59א that the Wikisource text does not have. If anyone edits the list, or the law,
the proof fails. Every fault counted below is in such a proved list, and is proved absent,
not just misplaced: the kernel searches the law's whole anchor list, and a cited law name must sort between two
neighbors of the corpus key index, whose order is itself proved (`keys_sorted` in `src/Book/Index.lean`).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/faults-dark.svg">
  <img src="assets/faults-light.svg" alt="Faults by kind" width="724">
</picture>

| Check | Checked | Not found | List |
|---|--:|--:|---|
| A reference to an anchor of the same law (`{{ח:פנימי}}`) | <!-- internal --> 141,229 | <!-- internal_faults --> 450 | [faults-internal.csv](data/results/faults-internal.csv) |
| A reference to another law (`{{ח:חיצוני}}`) | <!-- external --> 123,617 | <!-- external_faults --> 598 | [faults-external.csv](data/results/faults-external.csv) |
| A reference to a section of another law | <!-- cross --> 68,830 | <!-- cross_faults --> 239 | [faults-cross.csv](data/results/faults-cross.csv) |
| A definition borrowed from another law ("כהגדרתו בחוק...") | <!-- borrowed --> 11,931 | <!-- borrowed_faults --> 4,239 | [faults-borrowed.csv](data/results/faults-borrowed.csv) |

These are faults in the Wikisource text, not claims that a law is wrong. A broken reference can be a slip in the
wiki markup, a page Wikisource does not have yet, or an error in the law itself; telling them apart needs Reshumot.
A borrowed definition "not found in the cited law's definitions" is not always an error either: the cited law may
define the term inline in a later section, or only use it without defining it, or the term may be missing from the
Wikisource text.

The proved lists also hold <!-- elsewhere --> 72 entries that are not faults and are not counted: the text exists, outside
the book. Either the cited page is elsewhere on Wikisource (the declarations of places of detention), or the book's page
is only a link to the official site that publishes the text (the import orders, the customs tariff). They are in
[refs-elsewhere.csv](data/results/refs-elsewhere.csv).

### Checked by hand

Four of the faults, compared with other published copies of the same law. One is in the law itself, two are typos in
the Wikisource copy, and on one the copies disagree:

| Law | Cites | Other copies | Verdict |
|---|---|---|---|
| Business Licensing Law, s. 8א1(א)(4) | Planning and Building Law, s. 203א | [Nevo](https://www.nevo.co.il/law_html/law00/74267.htm) also says 203א; [Reshumot](https://www.gov.il/BlobFolder/reports/the_planning_and_building_law_chapter_ten/he/The_Planning_and_Building_Law_Chapter_Ten.pdf) has the definition in s. 203 | An error in the law |
| Prevention of Sexual Harassment Law, s. 3(א)(6)(ב) | Penal Law, s. 37א | [Nevo](https://www.nevo.co.il/law_html/law00/72507.htm) and the [National Insurance Institute](https://www.btl.gov.il/Laws1/02_0131_000000.pdf) say 347א | A Wikisource typo |
| Combating Criminal Organizations Law, first schedule | Penal Law, s. 412ד(א) | [Nevo](https://www.nevo.co.il/law_html/law00/73701.htm) and [gov.il](https://www.gov.il/BlobFolder/dynamiccollectorresultitem/traf923/he/Law%20on%20Combating%20Criminal%20Organizations.pdf) say 413ד(א) | A Wikisource typo |
| Income Tax Ordinance, s. 187(ד) | s. 59א(א) | [Nevo](https://www.nevo.co.il/law_html/law00/84255.htm) says 159א(א); the [National Insurance Institute](https://www.btl.gov.il/Laws1/02_0103_000000.pdf) says 59א(א) | Open: needs Reshumot |

### Why Lean and not a script?

A script could find the same faults. In Lean, the list of faults is a theorem about the law: nobody, person or model,
can change the law or the list without a proof failing.

## Browse the law book

[`src/Book/README.md`](src/Book/README.md) lists every law by title, one page per letter. A law file reads top to bottom:
its provisions in order, one per line, as `⟨kind, anchor, number, heading, amendment note, text⟩`,

```lean
⟨.clause, "סעיף 1", "1", "חופש מידע", "", "לכל אזרח ישראלי או תושב הזכות לקבל מידע מרשות ציבורית בהתאם להוראות חוק זה."⟩,
```

then its defined terms, its Reshumot publication records, its anchors and its references (see the
[Freedom of Information Law](src/Book/L279.lean)). The types and the checks are in
[`src/IlLaw/Basic.lean`](src/IlLaw/Basic.lean), with small worked examples in [`src/IlLaw/Examples.lean`](src/IlLaw/Examples.lean).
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
from the dump ([uv](https://docs.astral.sh/uv/) runs the Python tools; they need no packages):

```sh
mkdir -p .cache
curl -L -o .cache/hewikisource-pages-articles.xml.bz2 \
  https://dumps.wikimedia.org/hewikisource/20261201/hewikisource-20261201-pages-articles.xml.bz2
uv run tools/load_dump.py        # checks sha1 eba4d4c32f4cc1a87ecd2d63ff19add65305aa94
uv run tools/generate.py         # writes src/Book/, data/results/ and data/raw/explorer.db
uv run tools/readme_assets.py    # redraws the charts above
uv run -m unittest discover -s tests
```

To check it with Lean ([elan](https://github.com/leanprover/elan) installs the toolchain named in `lean-toolchain`):

```sh
lake build IlLaw                              # the types and the examples, in seconds
uv run tools/build_serial.py Book.L279        # one law and what it imports
uv run tools/build_serial.py --all            # the whole book, one module at a time
```

CI ([`.github/workflows/build.yml`](.github/workflows/build.yml)) runs the Python tests, builds `IlLaw` and checks the
web viewer; it does not build the book, which takes hours. The book is proved locally with `tools/build_serial.py`,
one module at a time on purpose: a bare `lake build Book` runs one Lean process
per core, and the heaviest modules (the corpus key index, the largest laws) take 3 to 5 GB each.

## Web viewer

[`src/viewer`](src/viewer) is a Hebrew web app over the same data: a home page with the counts, the four faults checked
by hand and the most-cited laws, a page for every law with its text, its proved faults marked at their sections, and
the laws it cites and that cite it, and pages about the project and its sources. It is a Next.js app with Drizzle, run with [bun](https://bun.sh). It reads a sqlite file that
`tools/generate.py` writes in the same run as the Lean files, `data/raw/explorer.db` (not committed); the hosted
site reads the same file from [Turso](https://turso.tech).

```sh
cd src/viewer
cp .env.example .env.local    # points at ../../data/raw/explorer.db
bun install
bun test
bun run dev
```

The hosted site runs on Vercel with root directory `src/viewer` and three environment values: `TURSO_DATABASE_URL`,
`TURSO_AUTH_TOKEN` (read-only) and `CRON_SECRET`. Only commits that change `src/viewer` redeploy
([`scripts/ignore-build.sh`](src/viewer/scripts/ignore-build.sh)), so Lean and Python commits keep the page cache.

To refresh the site's data:

1. Regenerate (see Rebuild) and prove the book: `uv run tools/build_serial.py --all`. A run that succeeds writes
   [`data/proof.json`](data/proof.json): the toolchain, the module count and a digest of every Lean source it proved.
   Commit it with the regenerated files. If the dump is new, update its date in the site footer
   ([`src/viewer/app/layout.tsx`](src/viewer/app/layout.tsx)), on the sources page
   ([`src/viewer/app/references/page.tsx`](src/viewer/app/references/page.tsx)) and under Limits below, and check
   the section links in [`src/viewer/content/checked.tsx`](src/viewer/content/checked.tsx).
2. `uv run tools/upload_db.py`. It refuses unless the working tree is clean, the database matches
   `data/results/summary.json` and the committed Lean and results files, and `data/proof.json` matches the Lean
   sources exactly. Then it creates a new Turso database from the file (Turso cannot shrink a database, so every
   refresh is a new one) and prints `TURSO_DATABASE_URL` and a read-only `TURSO_AUTH_TOKEN`.
3. Set both in the Vercel project, Preview first, then Production. Redeploy with the ignored build step turned off
   (a switch in the Redeploy dialog), because the commit may not touch `src/viewer`.
4. When the new production deployment is Ready and its home page numbers match `data/results/summary.json`, delete
   the database from the refresh before the previous one (`turso db destroy <name>`), so an instant rollback still
   finds its database.

Turso's free plan archives a database after 10 days without queries. A daily Vercel cron calls `/api/keep-alive`
with `CRON_SECRET` to keep it active; if it was archived anyway, `turso group unarchive <group>` restores it.

## Limits

- **Structure and text, not meaning.** The book knows which provision cites which, and which term is defined
  where. It does not know what a provision requires, permits or computes.
- **The Wikisource text.** Tables are kept as rows of cells, formulas as their TeX source; images are left out.
- **One snapshot.** The dump of 2026-12-01; each law file names its Wikisource revision.
- **Checked by machine.** A person has checked four faults. No lawyer has reviewed it.

## License

The code is licensed under [Apache-2.0](LICENSE). The law text and every generated file (`src/Book/`, `data/results/`,
`data/manifest.csv`, the viewer's database) are licensed under CC BY-SA 4.0, credited to the contributors of Hebrew Wikisource; see
[LICENSE-DATA.md](LICENSE-DATA.md).
