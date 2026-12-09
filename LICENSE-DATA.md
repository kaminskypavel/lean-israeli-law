# License of the law text and the generated files

The code in this repository (`tools/`, `tests/`, `src/IlLaw/`, `src/IlLaw.lean`, the web
viewer in `src/viewer/`, the build files) is licensed under the Apache License 2.0; see [LICENSE](LICENSE).

The law text, and every file generated from it, is licensed under the
[Creative Commons Attribution-ShareAlike 4.0 International license](https://creativecommons.org/licenses/by-sa/4.0/)
(CC BY-SA 4.0). This covers:

- `src/Book/`: the Lean law book and its title index;
- `data/results/`: the fault lists and counts;
- `data/manifest.csv`: the list of laws with their Wikisource revisions.
- the web viewer's database (`data/raw/explorer.db`, built by `tools/generate.py` and
  published on Turso, not committed) and every page and image the viewer renders from it.

**Credit:** the text is taken from the Open Law Book (ספר החוקים הפתוח) of
[Hebrew Wikisource](https://he.wikisource.org/), written by its contributors.
Each file in `src/Book/` names the Wikisource page and revision it was generated from;
the page history there lists the authors. Source: the Hebrew Wikisource dump of
2026-12-01.

**Changes:** the wiki markup is converted to plain text and Lean values, and
references and defined terms are extracted from it. The wording of the law is
not changed.

This is not the official text of Israeli law and it is not legal advice. The
official text is the one published in Reshumot (רשומות).
