import json
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.abspath("tools"))
import readme_assets  # noqa: E402

FIXTURE = {"laws": 11, "provisions": 2222, "internal": 3333, "internal_faults": 44,
           "external": 5555, "external_faults": 66, "external_no-such-page": 61,
           "cross": 7777, "cross_faults": 88, "borrowed": 999, "borrowed_faults": 123}


class ReadmeAssetsTest(unittest.TestCase):
    def test_charts_carry_the_summary_numbers(self):
        c = readme_assets.THEMES["light"]
        pipe = readme_assets.pipeline(FIXTURE, c)
        bars = readme_assets.faults(FIXTURE, c)
        for v in ("11 laws", "2,222 provisions", "8,888 references", "198 broken refs", "123 unmatched terms"):
            self.assertIn(v, pipe)
        for v in ("44", "3,333", "66", "5,555", "61", "88", "7,777", "123", "999"):
            self.assertIn(v, bars)

    def test_readme_numbers_match_the_summary(self):
        with open("data/results/summary.json") as f:
            summary = json.load(f)
        with open("README.md") as f:
            readme = f.read()
        for key, value in re.findall(r"<!-- (\S+) -->\s*([\d,]+)", readme):
            self.assertEqual(int(value.replace(",", "")), summary[key], key)
        for keys in (("internal", "external"), ("internal_faults", "external_faults", "cross_faults")):
            self.assertIn(f"{sum(summary[k] for k in keys):,}", readme)


if __name__ == "__main__":
    unittest.main()
