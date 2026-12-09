import contextlib
import hashlib
import os
import sqlite3
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.abspath("tools"))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import export_db  # noqa: E402
import generate  # noqa: E402
from test_generate import LAW_X, law  # noqa: E402

# Cites חוק X twice (one pair, two references), cites itself, borrows a term
# חוק X does not define, and misses an anchor under a site two provisions share.
LAW_A = """{{ח:פנימי|סעיף 8|סעיף 8}}
{{ח:התחלה}}
{{ח:כותרת|חוק א, התשפ״ז–2026}}
{{ח:סעיף|1|הגדרות}}
{{ח:ת}} בחוק זה –
{{ח:ת|סוג=הגדרה}} ”המעסיק“ – כהגדרתו ב{{ח:חיצוני|חוק X#סעיף 1|סעיף 1 לחוק X}};
{{ח:סעיף|2|תחולה}}
{{ח:ת}} לפי {{ח:חיצוני|חוק X|חוק X}} ו{{ח:חיצוני|חוק א|חוק זה}} ו{{ח:חיצוני|חוק חסר|חוק חסר}}.
{{ח:סעיף*|(1)||עוגן=פרט}}
{{ח:ת}} פרט ראשון.
{{ח:סעיף*|(2)||עוגן=פרט}}
{{ח:ת}} ראו {{ח:פנימי|סעיף 9|סעיף 9}}.
{{ח:סוף}}"""


def corpus():
    laws = [law(10, "חוק א", LAW_A), law(2, "חוק X", LAW_X)]
    return laws, generate.analyze(laws, set())


class ExportTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = os.path.join(self.tmp.name, "explorer.db")
        self.laws, (self.keys, self.out, self.rows, self.stats) = corpus()
        export_db.write_export(self.out, self.rows, self.stats, self.path, "d1")
        self.db = sqlite3.connect(self.path)

    def tearDown(self):
        self.db.close()
        self.tmp.cleanup()

    def q(self, sql, *args):
        return self.db.execute(sql, args).fetchall()

    def faults(self, pageid, kind):
        return self.q("SELECT site, ordinal, target_law, target_anchor, shown FROM fault "
                      "WHERE pageid = ? AND kind = ? ORDER BY rowid", pageid, kind)

    def test_row_counts_match_the_corpus(self):
        self.assertEqual(self.q("SELECT count(*) FROM law")[0][0], 2)
        provisions = sum(len(o["doc"]["provisions"]) for o in self.out.values())
        self.assertEqual(self.q("SELECT count(*) FROM provision")[0][0], provisions)
        proved = sum(len(o[k]) for o in self.out.values()
                     for k in ("int_faults", "ext_faults", "cross_faults", "borrow_faults"))
        self.assertEqual(self.q("SELECT count(*) FROM fault")[0][0], proved)
        self.assertEqual(proved, 4)

    def test_meta_holds_the_stats_and_digest(self):
        meta = export_db.read_meta(self.path)
        self.assertEqual(meta.pop("digest"), "d1")
        self.assertEqual(meta, self.stats)

    def test_fault_placement(self):
        # the site before the law starts, in a law with no preamble: law level
        # the site two provisions share: the one whose text shows the reference
        shared, = self.q("SELECT ordinal FROM provision WHERE pageid = 10 AND anchor = 'פרט' "
                         "AND text LIKE '%סעיף 9%'")[0]
        self.assertEqual([(s, o) for s, o, *_ in self.faults(10, "internal")],
                         [("פתיח", None), ("פרט", shared)])
        # a site one provision holds: that provision
        (site, ordinal, *_), = self.faults(10, "external")
        anchor, = self.q("SELECT anchor FROM provision WHERE pageid = 10 AND ordinal = ?", ordinal)[0]
        self.assertEqual((site, anchor), ("סעיף 2", "סעיף 2"))

    def test_fault_after_its_anchor_sits_where_its_text_is(self):
        # the preamble's site runs on through an unanchored section
        text = """{{ח:התחלה}}
{{ח:כותרת|חוק ב, התשפ״ז–2026}}
הואיל וראוי לחוקק.
{{ח:סעיף*|א}}
{{ח:ת}} ראו {{ח:פנימי|סעיף 7|סעיף 7}}.
{{ח:סעיף|1|כותרת}}
{{ח:ת}} טקסט.
{{ח:סוף}}"""
        _, out, rows, stats = generate.analyze([law(20, "חוק ב", text)], set())
        path = os.path.join(self.tmp.name, "b.db")
        export_db.write_export(out, rows, stats, path, "d2")
        with contextlib.closing(sqlite3.connect(path)) as db:
            (site, ordinal), = db.execute("SELECT site, ordinal FROM fault").fetchall()
            kind, = db.execute("SELECT kind FROM provision WHERE ordinal = ?", (ordinal,)).fetchone()
        self.assertEqual((site, kind, ordinal), ("פתיח", "clause", 1))

    def test_external_fault_names_the_missing_page(self):
        self.assertEqual([r[2:] for r in self.faults(10, "external")], [("חוק חסר", "", "חוק חסר")])

    def test_borrowed_fault_keeps_key_and_shown_term(self):
        (site, ordinal, target_law, key, shown), = self.faults(10, "borrowed")
        self.assertEqual((target_law, key, shown), ("חוק X", "מעסיק", "המעסיק"))
        self.assertEqual(self.q("SELECT target_pageid FROM fault WHERE kind = 'borrowed'")[0][0], 2)

    def test_citations_count_distinct_laws_without_self(self):
        self.assertEqual(self.q("SELECT from_pageid, to_pageid, refs FROM citation"), [(10, 2, 2)])
        self.assertEqual(self.q("SELECT pageid, cites, cited_by FROM law ORDER BY pageid"),
                         [(2, 0, 1), (10, 1, 0)])
        self.assertEqual(self.q("SELECT rank, pageid FROM top_cited"), [(1, 2), (2, 10)])

    def test_law_row(self):
        self.assertEqual(self.q("SELECT page_title, display_title, year, revid, faults_internal, "
                                "faults_external, faults_cross, faults_borrowed FROM law WHERE pageid = 10"),
                         [("חוק א", "חוק א, התשפ״ז–2026", 2026, 110, 2, 1, 0, 1)])

    def test_file_is_ready_for_turso_import(self):
        self.assertEqual(self.q("PRAGMA journal_mode")[0][0], "wal")
        self.assertEqual(self.q("PRAGMA page_size")[0][0], 4096)
        self.assertEqual(self.q("PRAGMA auto_vacuum")[0][0], 0)
        self.db.close()
        self.assertFalse(os.path.exists(self.path + "-wal"))
        self.db = sqlite3.connect(self.path)

    def test_per_law_queries_use_an_index(self):
        for sql in ("SELECT * FROM provision WHERE pageid = 1 ORDER BY ordinal",
                    "SELECT * FROM citation WHERE to_pageid = 1",
                    "SELECT * FROM citation WHERE from_pageid = 1",
                    "SELECT * FROM fault WHERE pageid = 1",
                    "SELECT * FROM publication WHERE pageid = 1"):
            plan = " ".join(r[-1] for r in self.q("EXPLAIN QUERY PLAN " + sql))
            self.assertNotRegex(plan, r"^SCAN|\bSCAN \w+$", sql)
            self.assertIn("USING", plan, sql)

    def test_export_is_repeatable(self):
        def dump(path):
            with sqlite3.connect(path) as db:
                return list(db.iterdump())
        again = os.path.join(self.tmp.name, "again.db")
        export_db.write_export(self.out, self.rows, self.stats, again, "d1")
        self.assertEqual(dump(self.path), dump(again))

    def test_rewrite_replaces_the_file_and_its_journal(self):
        with open(self.path + "-wal", "wb") as f:
            f.write(b"stale journal")
        self.db.close()
        export_db.write_export(self.out, self.rows, self.stats, self.path, "d2")
        self.assertFalse(os.path.exists(self.path + "-wal"))
        self.db = sqlite3.connect(self.path)
        self.assertEqual(export_db.read_meta(self.path)["digest"], "d2")


class DigestTest(unittest.TestCase):
    def test_digest_follows_file_contents(self):
        with tempfile.TemporaryDirectory() as tmp:
            for name, text in [("a/x.lean", "x"), ("a/sub/y.lean", "y"), ("b/s.json", "{}")]:
                os.makedirs(os.path.dirname(os.path.join(tmp, name)), exist_ok=True)
                with open(os.path.join(tmp, name), "w") as f:
                    f.write(text)
            roots = [os.path.join(tmp, "a"), os.path.join(tmp, "b")]
            first = export_db.output_digest(roots)
            self.assertEqual(first, export_db.output_digest(roots))
            with open(os.path.join(tmp, "a/sub/y.lean"), "w") as f:
                f.write("changed")
            self.assertNotEqual(first, export_db.output_digest(roots))

    def test_digest_covers_the_exporter_itself(self):
        # a changed exporter must invalidate a database the old one wrote
        with open(export_db.__file__, "rb") as f:
            source = f.read()
        self.assertEqual(export_db.output_digest([]), hashlib.sha256(source + b"\0").hexdigest())


if __name__ == "__main__":
    unittest.main()
