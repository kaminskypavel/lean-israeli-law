import os
import sys
import unittest

sys.path.insert(0, os.path.abspath("tools"))
import upload_db  # noqa: E402

SUMMARY = {"laws": 6204, "external_faults": 617}


def ready(**over):
    args = dict(meta={**SUMMARY, "digest": "abc"}, summary=SUMMARY, digest="abc",
                tree_clean=True, proof={"digest": "p1"}, proof_digest="p1", journal_bytes=0)
    args.update(over)
    return upload_db.check_ready(**args)


class CheckReadyTest(unittest.TestCase):
    def test_all_conditions_hold(self):
        self.assertEqual(ready(), [])

    def test_stats_mismatch_names_the_key(self):
        reasons = ready(meta={"laws": 6204, "external_faults": 616, "digest": "abc"})
        self.assertEqual(len(reasons), 1)
        self.assertIn("external_faults", reasons[0])

    def test_digest_from_another_run(self):
        self.assertIn("another run", ready(digest="def")[0])

    def test_dirty_tree(self):
        self.assertIn("not clean", ready(tree_clean=False)[0])

    def test_no_proof_record(self):
        self.assertIn("build_serial.py --all", ready(proof=None)[0])

    def test_proof_record_for_other_sources(self):
        self.assertIn("other Lean sources", ready(proof_digest="p2")[0])

    def test_leftover_journal(self):
        self.assertIn("journal", ready(journal_bytes=4096)[0])

    def test_every_reason_is_reported(self):
        self.assertEqual(len(ready(digest="def", tree_clean=False, proof=None, journal_bytes=1)), 4)


if __name__ == "__main__":
    unittest.main()
