import os
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, "tools")
import wikitext  # noqa: E402
from wikitext import base, document, lost_words, match_key, norm, parse, title_of, year_of  # noqa: E402

SAMPLE = """{{ח:התחלה}}
{{ח:כותרת|חוק לדוגמה, התשפ״ז–2026}}
{{ח:פתיח-התחלה}}
{{ח:תיבה|ס״ח תשכ״ג, 136|חוק פיצויי פיטורים|https://fs.knesset.gov.il/5/law/5_lsr_207660.pdf}}.
{{ח:סוגר}}
{{ח:קטע2|פרק א|פרק א׳: כללי}}
{{ח:סעיף|1|הגדרות}}
{{ח:ת}} כאמור ב{{ח:פנימי|סעיף 2(ב)|סעיף 2(ב)}} ולפי {{ח:חיצוני|חוק הירושה#סעיף 5|סעיף 5 לחוק הירושה}}.
{{ח:ת|סוג=הגדרה}} ”עונה“{{ח:הערה|,}} לענין חוק זה – תקופה של שנה;
{{ח:ת|סוג=הגדרה}} ”עובד“ – כהגדרתו ב{{ח:חיצוני|חוק X#סעיף 1|סעיף 1 לחוק X}};
{{ח:ת|סוג=הגדרה}} ”המעביד־הקודם“ – מי שהעביד את העובד לפני כן;
{{ח:סעיף|2|ביצוע {{ח:פנימי|תוספת 1|התוספת}}|תיקון: תשל״ו, תש״ע}}
{{ח:ת}} השר ימנה ממונה (להלן – הממונה) ויפעל לפי {{ח:פנימי|סעיף 9|סעיף 9}} ו{{ח:חיצוני|https://example.org|קישור}}.
{{ח:קטע2|תוספת 1|תוספת ראשונה}}
{{ח:סעיף*|(1)||עוגן=תוספת 1 פרט 1}}
<table>
<tr id="תוספת 1 פרט 2"><td>שורה</td><td>תא &quot;שני&quot;</td></tr>
</table>
{{ח:סוף}}"""


def doc():
    return document(SAMPLE)


class ParseTest(unittest.TestCase):
    def test_anchors_and_refs(self):
        anchors, internal, external = parse(SAMPLE)
        self.assertEqual(anchors, ["תוספת 1 פרט 2", "פרק א", "סעיף 1", "סעיף 2", "תוספת 1", "תוספת 1 פרט 1"])
        self.assertEqual(internal, [("סעיף 1", "סעיף 2(ב)"), ("סעיף 2", "תוספת 1"), ("סעיף 2", "סעיף 9")])
        self.assertEqual(external, [("סעיף 1", "חוק הירושה#סעיף 5"), ("סעיף 1", "חוק X#סעיף 1"),
                                    ("סעיף 2", "https://example.org")])

    def test_subsection_reference_points_at_section(self):
        self.assertEqual(base("סעיף_2(ב)(1)"), "סעיף 2")

    def test_direction_marks_are_dropped(self):
        self.assertEqual(norm("חוק X\u200f#סעיף_1\u200e"), "חוק X#סעיף 1")

    def test_entities_are_decoded(self):
        self.assertEqual(norm("צו הגז (מכלי גפ&quot;מ)"), 'צו הגז (מכלי גפ"מ)')


class DocumentTest(unittest.TestCase):
    def test_provisions_in_document_order(self):
        got = [(p["kind"], p["anchor"], p["number"], p["heading"]) for p in doc()["provisions"]]
        self.assertEqual(got, [
            ("division", "פרק א", "", "פרק א׳: כללי"),
            ("clause", "סעיף 1", "1", "הגדרות"),
            ("clause", "סעיף 2", "2", "ביצוע התוספת"),
            ("division", "תוספת 1", "", "תוספת ראשונה"),
            ("clause", "תוספת 1 פרט 1", "(1)", ""),
            ("row", "תוספת 1 פרט 2", "", ""),
        ])

    def test_amendment_note(self):
        self.assertEqual(doc()["provisions"][2]["amendment"], "תיקון: תשל״ו, תש״ע")

    def test_sub_items_keep_labels_one_per_line(self):
        text = doc()["provisions"][1]["text"]
        self.assertEqual(text.split("\n")[0], "כאמור בסעיף 2(ב) ולפי סעיף 5 לחוק הירושה.")
        self.assertIn("\n”עונה“ [,] לענין חוק זה – תקופה של שנה;\n", text)

    def test_definitions_with_their_site(self):
        self.assertEqual(doc()["definitions"], [
            ("עונה", "עונה", "סעיף 1"),
            ("עובד", "עובד", "סעיף 1"),
            ("המעביד־הקודם", "מעביד הקודם", "סעיף 1"),
            ("הממונה", "ממונה", "סעיף 2"),
        ])

    def test_borrowed_definition(self):
        self.assertEqual(doc()["borrows"], [("סעיף 1", "עובד", "עובד", "חוק X", "סעיף 1")])

    def test_match_key(self):
        self.assertEqual(match_key("המעביד־הקודם"), "מעביד הקודם")
        self.assertEqual(match_key("ה"), "ה")

    def test_publication_record_leaves_the_text(self):
        d = doc()
        self.assertEqual(d["publications"], [
            ("ס״ח תשכ״ג, 136", "חוק פיצויי פיטורים", "https://fs.knesset.gov.il/5/law/5_lsr_207660.pdf")])
        self.assertFalse(any("פיצויי" in p["text"] for p in d["provisions"]))

    def test_markup_damage_does_not_swallow_the_rest(self):
        page = ("{{ח:התחלה}}\n<!-- {{ח:סוף}} {{ח:סעיף|7}} {{ח:פנימי|סעיף 99}} -->\n{{ח:סעיף|1}}\n"
                "{{ח:ת}} א {{שבורה\n{{ח:סעיף|2|תחולה}}\n{{ח:ת}} ב.\n{{ח:סוף}}")
        anchors, internal, _ = parse(page)
        self.assertEqual((anchors, internal), (["סעיף 1", "סעיף 2"], []))
        self.assertEqual([p["anchor"] for p in document(page)["provisions"]], ["סעיף 1", "סעיף 2"])
        self.assertEqual(lost_words(page, "x", document(page)), {})

    def test_publication_url_is_decoded(self):
        page = "{{ח:התחלה}}\n{{ח:סעיף|1}}\nא.\n{{ח:תיבה|ס״ח|חוק|https://x.il/d?p{{=}}1&amp;q{{=}}2}}\n{{ח:סוף}}"
        self.assertEqual(document(page)["publications"], [("ס״ח", "חוק", "https://x.il/d?p=1&q=2")])

    def test_title_and_year(self):
        self.assertEqual(title_of(SAMPLE, "x"), "חוק לדוגמה, התשפ״ז–2026")
        self.assertEqual(year_of("חוק חופש המידע, התשנ״ח–1998"), 1998)
        self.assertIsNone(year_of("פקודת העיריות [נוסח חדש]"))

    def test_table_row_cells_and_entities(self):
        row = doc()["provisions"][-1]
        self.assertEqual(row["text"], 'שורה | תא "שני"')


class CoverageTest(unittest.TestCase):
    def test_sample_keeps_every_word(self):
        self.assertFalse(lost_words(SAMPLE, title_of(SAMPLE, "x"), doc()))

    def test_reference_target_is_not_a_visible_word(self):
        page = "{{ח:התחלה}}\n{{ח:סעיף|2|ביצוע {{ח:פנימי|תוספת 1|התוספת}}}}\n{{ח:סוף}}"
        self.assertFalse(lost_words(page, "", document(page)))

    def test_coverage_does_not_trust_the_renderer(self):
        with mock.patch.object(wikitext, "render", lambda s: ""):
            d = document(SAMPLE)
            lost = lost_words(SAMPLE, title_of(SAMPLE, "x"), d)
        self.assertTrue(lost)

    def test_a_dropped_word_is_reported(self):
        d = doc()
        d["provisions"][-1]["text"] = "שורה"
        self.assertEqual(dict(lost_words(SAMPLE, title_of(SAMPLE, "x"), d)), {"תא": 1, "שני": 1})


class LoadDumpTest(unittest.TestCase):
    def test_wrong_sha1_stops(self):
        with tempfile.NamedTemporaryFile(suffix=".bz2") as f:
            f.write(b"not the dump")
            f.flush()
            r = subprocess.run([sys.executable, os.path.join("tools", "load_dump.py"), f.name],
                               capture_output=True, text=True)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("expected eba4d4c32f4cc1a87ecd2d63ff19add65305aa94", r.stderr)
        self.assertIn("sha1 ", r.stderr)


if __name__ == "__main__":
    unittest.main()
