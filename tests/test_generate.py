import contextlib
import os
import re
import sqlite3
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.abspath("tools"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import generate  # noqa: E402
from test_wikitext import SAMPLE  # noqa: E402

LAW_X = """{{ח:התחלה}}
{{ח:כותרת|חוק X, התשפ״ז–2026}}
{{ח:סעיף|1|הגדרות}}
{{ח:ת}} בחוק זה –
{{ח:ת|סוג=הגדרה}} ”עובד“ – מי שמועסק בשכר;
{{ח:סוף}}"""


def law(pageid, title, wikitext):
    return dict(pageid=pageid, title=title, revid=100 + pageid, timestamp="2026-12-01T00:00:00Z",
                redirects=[], wikitext=wikitext)


def corpus():
    laws = [law(1, "חוק לדוגמה", SAMPLE), law(2, "חוק X", LAW_X)]
    return laws, generate.analyze(laws, set())


def unlit(s):
    """Read back a Lean string literal as written by generate.lit."""
    assert s[0] == s[-1] == '"'
    simple = {'"': '"', "\\": "\\", "n": "\n", "t": "\t"}
    return re.sub(r'\\(x[0-9a-f]{2}|u[0-9a-f]{4}|["\\nt])',
                  lambda m: simple.get(m[1]) or chr(int(m[1][1:], 16)), s[1:-1])


class GenerateTest(unittest.TestCase):
    def test_internal_fault_theorem(self):
        laws, (keys, out, rows, stats) = corpus()
        text = generate.law_module(out["חוק לדוגמה"])
        self.assertIn('theorem law_1_internal : internalFaults law_1 = [\n    ("סעיף 2", "סעיף 9")\n  ] '
                      ':= by decide +kernel', text)

    def test_each_provision_on_its_own_line(self):
        laws, (keys, out, rows, stats) = corpus()
        text = generate.law_module(out["חוק לדוגמה"])
        lines = [l for l in text.split("\n") if l.startswith("  ⟨.")]
        self.assertEqual(len(lines), len(out["חוק לדוגמה"]["doc"]["provisions"]))
        self.assertTrue(lines[1].startswith('  ⟨.clause, "סעיף 1", "1", "הגדרות", ""'))

    def test_literal_escapes_and_round_trips(self):
        s = 'a "quoted" \\ back\nline\ttab ‎ bidi \x01 ctl ”עובד“'
        out = generate.lit(s)
        self.assertNotIn("\n", out)
        self.assertNotIn("‎", out)
        self.assertIn("\\u200e", out)
        self.assertEqual(unlit(out), s)

    def test_missing_law_in_csv_and_theorem(self):
        laws, (keys, out, rows, stats) = corpus()
        self.assertEqual(rows["external"], [["חוק לדוגמה", "סעיף 1", "חוק הירושה", "no-such-page"]])
        text = generate.law_module(out["חוק לדוגמה"])
        self.assertIn('externalFaults keys law_1 = [\n    ("סעיף 1", "חוק הירושה")\n  ]', text)
        self.assertEqual(stats["external_faults"], 1)
        self.assertIn(("סעיף 1", "חוק הירושה", 1), out["חוק לדוגמה"]["ext_refs"])  # sorts between the two keys

    def test_borrow_from_a_missing_law_is_one_external_fault(self):
        page = LAW_X.replace("מי שמועסק בשכר", "כהגדרתו ב{{ח:חיצוני|חוק Y#סעיף 1|חוק Y}}")
        _, _, rows, stats = generate.analyze([law(2, "חוק X", page)], set())
        self.assertEqual((stats["borrowed_law_missing"], stats["borrowed_faults"], stats["external_faults"]),
                         (1, 0, 1))
        self.assertEqual(rows["borrowed"], [])

    def test_cited_name_with_direction_marks_resolves(self):
        page = LAW_X.replace("מי שמועסק בשכר", "ראו {{ח:חיצוני|חוק X\u200f|חוק X}}")
        _, _, rows, stats = generate.analyze([law(1, "חוק A", page), law(2, "חוק X", LAW_X)], set())
        self.assertEqual((stats["external"], stats["external_faults"]), (1, 0))

    def test_target_kept_elsewhere_is_proved_absent_but_no_fault(self):
        # a Wikisource page outside the book, and a book page that only links to the official site
        order = "{{ח:התחלה}}\n{{ח:חיצוני|https://example.org/order|'''צו Z''' מפורסם באתר המשרד}}.\n{{ח:סוף}}"
        page = LAW_X.replace("מי שמועסק בשכר", "כהגדרתו ב{{ח:חיצוני|צו Z#סעיף 2|סעיף 2 לצו Z}}, לפי "
                             "{{ח:חיצוני|אוסף הכרזות|הכרזה}}")
        laws = [law(2, "חוק X", page), law(3, "צו Z", order)]
        keys, out, rows, stats = generate.analyze(laws, {"אוסף הכרזות"})
        self.assertEqual([r[2:] for r in rows["elsewhere"]],
                         [["צו Z", "סעיף 2", "text-on-official-site"],
                          ["אוסף הכרזות", "", "other-wikisource-page"],
                          ["צו Z", "עובד", "text-on-official-site"]])
        self.assertEqual([stats[k] for k in ("external_faults", "cross_faults", "borrowed_faults", "elsewhere")],
                         [0, 0, 0, 3])
        # the theorem still says what the kernel proves: the name is not in the book's index
        self.assertIn('externalFaults keys law_2 = [\n    ("סעיף 1", "אוסף הכרזות")\n  ]',
                      generate.law_module(out["חוק X"]))
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "x.db")
            generate.export_db.write_export(out, rows, stats, path, "d")
            with contextlib.closing(sqlite3.connect(path)) as db:
                self.assertEqual(db.execute("SELECT count(*) FROM fault").fetchone(), (0,))
                self.assertEqual(db.execute("SELECT faults_external, faults_cross, faults_borrowed FROM law "
                                            "WHERE pageid = 2").fetchone(), (0, 0, 0))

    def test_title_cannot_close_its_doc_comment(self):
        page = LAW_X.replace("חוק X, התשפ״ז–2026", "חוק X -/ #eval 1 /-- y -/-")
        _, out, _, _ = generate.analyze([law(2, "חוק X", page)], set())
        line = next(l for l in generate.law_module(out["חוק X"]).split("\n") if l.startswith("/-- "))
        self.assertTrue(line.endswith(" -/"))
        self.assertNotIn("-/", line[:-2])
        self.assertNotIn("/-", line[3:])

    def test_untrusted_text_cannot_hide_or_break_lean(self):
        self.assertEqual(generate.doc("חוק \u202eX\u200f"), "חוק X")
        with self.assertRaises(ValueError):
            generate.lit("a\U000e0001b")  # Lean's \u takes four hex digits
        self.assertEqual(generate.md("חוק [א] | ב"), "חוק \\[א\\] &#124; ב")
        self.assertEqual(generate.index_module(["חוק A", "חוק B"]).count("def keys :"), 1)

    def test_cross_shard_imports_exactly_its_targets(self):
        laws, (keys, out, rows, stats) = corpus()
        shards = generate.cross_shards(laws, out)
        self.assertEqual(len(shards), 1)
        name, text = shards[0]
        self.assertEqual(re.findall(r"^import (\S+)", text, re.M), ["IlLaw.Basic", "Book.L2"])
        self.assertIn('crossFaults (law_1_cross) = []', text)
        self.assertIn('("סעיף 1", law_2, "עובד", 0)', text)
        self.assertIn('borrowFaults (law_1_borrowed) = []', text)

    def test_table_buckets(self):
        defs, expr = generate.table("t", [str(n) for n in range(10)])
        self.assertEqual(expr, "⟨4, [t_0, t_1, t_2]⟩")
        defs, expr = generate.table("t", ["a"])
        self.assertEqual(expr, "⟨1, [t]⟩")
        self.assertEqual(generate.table("t", []), ("", "⟨1, []⟩"))

    def test_index_pages_small_and_complete(self):
        rows = [(f"{chr(0x5d0 + n % 3)}חוק מספר {n:05d} " + "ב" * 80, 1990 + n % 30, n) for n in range(9000)]
        rows.append(("1 חוק", None, 99999))
        pages = generate.index_pages(rows)
        listed = []
        for path, text in pages.items():
            self.assertLess(len(text.encode()), generate.INDEX_LIMIT, path)
            listed += re.findall(r"\(\.\./L(\d+)\.lean\)", text)
        self.assertEqual(sorted(map(int, listed)), sorted(r[2] for r in rows))
        self.assertIn("index/other.md", pages)
        self.assertGreater(len(pages), 5)  # a letter of 3,000 rows needs more than one page

    def test_output_is_deterministic(self):
        a = corpus()[1]
        b = corpus()[1]
        self.assertEqual(generate.law_module(a[1]["חוק לדוגמה"]), generate.law_module(b[1]["חוק לדוגמה"]))
        self.assertEqual(generate.index_module(a[0]), generate.index_module(b[0]))


if __name__ == "__main__":
    unittest.main()
