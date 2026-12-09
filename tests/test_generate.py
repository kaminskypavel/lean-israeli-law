import sys
import unittest

sys.path.insert(0, "tools")
from generate import base, parse  # noqa: E402

SAMPLE = """{{ח:התחלה}}
{{ח:כותרת|חוק לדוגמה, התשפ״ז–2026}}
{{ח:קטע2|פרק א|פרק א׳: כללי}}
{{ח:סעיף|1|הגדרות}}
{{ח:ת}} כאמור ב{{ח:פנימי|סעיף 2(ב)|סעיף 2(ב)}} ולפי {{ח:חיצוני|חוק הירושה#סעיף 5|סעיף 5 לחוק הירושה}}.
{{ח:סעיף|2|ביצוע {{ח:פנימי|תוספת 1|התוספת}}}}
{{ח:ת}} ראו {{ח:פנימי|סעיף 9|סעיף 9}} ו{{ח:חיצוני|https://example.org|קישור}}.
{{ח:קטע2|תוספת 1|תוספת ראשונה}}
{{ח:סעיף*|(1)||עוגן=תוספת 1 פרט 1}}
{|
|- id="תוספת 1 פרט 2"
| שורה
|}
{{ח:סוף}}"""


class ParseTest(unittest.TestCase):
    def test_anchors_and_refs(self):
        anchors, internal, external = parse(SAMPLE)
        self.assertEqual(anchors, ["תוספת 1 פרט 2", "פרק א", "סעיף 1", "סעיף 2", "תוספת 1", "תוספת 1 פרט 1"])
        self.assertEqual(internal, [("סעיף 1", "סעיף 2(ב)"), ("סעיף 2", "תוספת 1"), ("סעיף 2", "סעיף 9")])
        self.assertEqual(external, [("סעיף 1", "חוק הירושה#סעיף 5"), ("סעיף 2", "https://example.org")])

    def test_subsection_reference_points_at_section(self):
        self.assertEqual(base("סעיף_2(ב)(1)"), "סעיף 2")

    def test_entities_are_decoded(self):
        from generate import norm
        self.assertEqual(norm("צו הגז (מכלי גפ&quot;מ)"), 'צו הגז (מכלי גפ"מ)')


if __name__ == "__main__":
    unittest.main()
