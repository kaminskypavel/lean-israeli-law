import csv
import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.abspath("tools"))
import build_serial  # noqa: E402

# A stand-in for `lake`: fails if another build is running, logs start and end.
FAKE_LAKE = r'''
import os, sys, time
mod = sys.argv[2]
if os.path.exists("lock"):
    sys.exit("two builds at once")
open("lock", "w").close()
with open("calls.log", "a") as f:
    f.write(f"start {mod}\n")
time.sleep(0.05)
with open("calls.log", "a") as f:
    f.write(f"end {mod}\n")
os.remove("lock")
print(f"Built {mod} (50ms)")
'''


class BuildSerialTest(unittest.TestCase):
    def setUp(self):
        self.old = os.getcwd()
        self.tmp = tempfile.TemporaryDirectory()
        os.chdir(self.tmp.name)
        os.makedirs("src/Book/Cross")

    def tearDown(self):
        os.chdir(self.old)
        self.tmp.cleanup()

    def write(self, module, text):
        with open(build_serial.path_of(module), "w") as f:
            f.write(text)

    def test_builds_closure_one_at_a_time(self):
        self.write("Book.A", "import IlLaw.Basic\nimport Book.B\nimport Book.C\n")
        self.write("Book.B", "import IlLaw.Basic\n")
        self.write("Book.C", "import Book.B\n")
        with open("fake.py", "w") as f:
            f.write(FAKE_LAKE)
        self.assertEqual(build_serial.main(["Book.A", "--lake", f"{sys.executable} fake.py"]), 0)
        with open("calls.log") as f:
            calls = f.read().split("\n")[:-1]
        self.assertEqual(calls, ["start Book.B", "end Book.B", "start Book.C", "end Book.C",
                                 "start Book.A", "end Book.A"])
        with open(build_serial.LOG) as f:
            rows = list(csv.DictReader(f))
        self.assertEqual([r["module"] for r in rows], ["Book.B", "Book.C", "Book.A"])
        self.assertTrue(all(r["ok"] == "1" and r["built"] == "1" for r in rows))

    def test_whole_book_writes_a_proof_record_that_follows_the_sources(self):
        with open("src/IlLaw.lean", "w") as f:
            f.write("")
        with open("lean-toolchain", "w") as f:
            f.write("leanprover/lean4:v4.23.0\n")
        self.write("Book.L1", "import IlLaw\n")
        self.write("Book.Cross.C001", "import Book.L1\n")
        with open("fake.py", "w") as f:
            f.write(FAKE_LAKE)
        self.assertEqual(build_serial.main(["--all", "--lake", f"{sys.executable} fake.py"]), 0)
        with open(build_serial.PROOF) as f:
            proof = json.load(f)
        self.assertEqual((proof["lean"], proof["modules"], proof["digest"]),
                         ("leanprover/lean4:v4.23.0", 3, build_serial.proof_digest()))
        self.write("Book.L1", "import IlLaw\n-- changed\n")
        self.assertNotEqual(proof["digest"], build_serial.proof_digest())

    def test_a_partial_build_writes_no_proof_record(self):
        self.write("Book.B", "")
        with open("fake.py", "w") as f:
            f.write(FAKE_LAKE)
        self.assertEqual(build_serial.main(["Book.B", "--lake", f"{sys.executable} fake.py"]), 0)
        self.assertFalse(os.path.exists(build_serial.PROOF))

    def test_sample_takes_largest_laws_and_heaviest_shards(self):
        for n in range(40):
            self.write(f"Book.L{n}", "x" * (n + 1))
        for n in range(4):
            self.write(f"Book.Cross.C00{n}", "x" * (10 * n + 1))
        laws, cross = build_serial.book_modules()
        picked = build_serial.sample(laws, cross)
        self.assertEqual(picked[:5], [f"Book.L{n}" for n in (39, 38, 37, 36, 35)])
        self.assertEqual(len(set(picked[5:25])), 20)
        self.assertEqual(picked[25:], ["Book.Cross.C003", "Book.Cross.C002"])

    def test_projection(self):
        rows = [dict(module="Book.L1", bytes="1000", seconds="2.0", peak_mb="300", ok="1", built="1"),
                dict(module="Book.L2", bytes="3000", seconds="4.0", peak_mb="900", ok="1", built="1"),
                dict(module="Book.L3", bytes="9000", seconds="0.3", peak_mb="100", ok="1", built="0"),
                dict(module="Book.Cross.C000", bytes="500", seconds="60.0", peak_mb="1500", ok="1", built="1")]
        # laws: seconds = 1 + 0.001 * bytes
        total, peak = build_serial.project(rows, {"L": [1000, 2000, 5000], "C": [500, 700]})
        self.assertAlmostEqual(total["L"], 2.0 + 3.0 + 6.0)
        self.assertAlmostEqual(total["C"], 120.0)
        self.assertEqual(peak, 1500)


if __name__ == "__main__":
    unittest.main()
