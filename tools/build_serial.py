"""Build Lean modules one at a time, in dependency order.

`lake build` builds stale imports in parallel, and a parallel build of the law
book has crashed a laptop. This script never runs two builds at once: it walks
the import closure of the modules named, and builds each module only after all
its imports, with one `lake build <module>` at a time. It records the seconds
and peak memory of each build in .cache/build-times.csv. A whole-book run that
succeeds writes data/proof.json, the record to commit and the one
tools/upload_db.py requires: the toolchain, the module count and the digest of
every Lean source it proved, so any later change voids it.

  python3 tools/build_serial.py Book.Cross.C003      # the shard and its whole closure
  python3 tools/build_serial.py --all                # the whole book, one module at a time
  python3 tools/build_serial.py --sample             # the sample measured before CI
  python3 tools/build_serial.py --project            # project a full build from the CSV

The sample is the 5 largest laws, 20 laws drawn with a fixed seed, and the 2
heaviest Cross shards (with their closures). The projection fits seconds per
module against file size over the measured law modules and Cross shards, and
applies the fit to every module of the book. Only modules the run actually
built count; a module that was already up to date is logged but not fitted.
"""
import argparse
import csv
import datetime
import json
import os
import random
import re
import shlex
import subprocess
import sys
import time

import export_db

LOG = ".cache/build-times.csv"
PROOF = "data/proof.json"
# Everything a full build depends on: the sources, the toolchain and the build config.
PROVED = ["src/IlLaw.lean", "src/IlLaw", "src/Book", "lean-toolchain", "lakefile.toml", "lake-manifest.json"]


def proof_digest():
    return export_db.tree_digest(PROVED)


def write_proof(modules):
    os.makedirs(os.path.dirname(PROOF), exist_ok=True)
    with open("lean-toolchain") as f:
        lean = f.read().strip()
    with open(PROOF, "w") as f:
        json.dump(dict(lean=lean, modules=modules, digest=proof_digest(),
                       finished=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")),
                  f, indent=2)
        f.write("\n")
IMPORT = re.compile(r"^import\s+(\S+)", re.M)


def path_of(module):
    return "src/" + module.replace(".", "/") + ".lean"  # lakefile srcDir


def imports(module):
    """The local modules a module imports (those with a source file here)."""
    with open(path_of(module)) as f:
        head = f.read(1 << 20)
    return [m for m in IMPORT.findall(head) if os.path.exists(path_of(m))]


def closure(modules):
    """The modules and everything they import, each after its imports."""
    order, seen = [], set()
    for root in modules:
        if root in seen:
            continue
        stack = [(root, iter(imports(root)))]
        seen.add(root)
        while stack:
            mod, it = stack[-1]
            nxt = next((m for m in it if m not in seen), None)
            if nxt is None:
                stack.pop()
                order.append(mod)
            else:
                seen.add(nxt)
                stack.append((nxt, iter(imports(nxt))))
    return order


RUN = ("import resource, subprocess, sys\n"
       "r = subprocess.run(sys.argv[1:])\n"
       "print(resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss, file=sys.stderr)\n"
       "sys.exit(r.returncode)\n")


def build(modules, lake="lake"):
    """Build each module of the closure in turn; one row per module in LOG."""
    os.makedirs(os.path.dirname(LOG), exist_ok=True)
    unit = 1 if sys.platform == "darwin" else 1024  # ru_maxrss: bytes on macOS, KiB on Linux
    with open(LOG, "a", newline="") as f:
        w = csv.writer(f)
        if f.tell() == 0:
            w.writerow(["module", "bytes", "seconds", "peak_mb", "ok", "built"])
        for mod in closure(modules):
            t = time.monotonic()
            r = subprocess.run([sys.executable, "-c", RUN, *shlex.split(lake), "build", mod],
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            secs = time.monotonic() - t
            last = r.stderr.strip().splitlines()[-1:]  # the child prints its peak last
            peak = int(last[0]) * unit // (1 << 20) if last and last[0].isdigit() else 0
            built = int(f"Built {mod} " in r.stdout or r.stdout.rstrip().endswith(f"Built {mod}"))
            w.writerow([mod, os.path.getsize(path_of(mod)), f"{secs:.2f}", peak, int(r.returncode == 0), built])
            f.flush()
            print(f"{mod}: {secs:.1f}s {peak} MB{'' if built else ' (up to date)'}", flush=True)
            if r.returncode:
                sys.stdout.write(r.stdout)
                sys.stderr.write(r.stderr)
                return r.returncode
    return 0


def book_modules():
    laws = sorted(f"Book.{f[:-5]}" for f in os.listdir("src/Book") if f.startswith("L") and f.endswith(".lean"))
    cross = sorted(f"Book.Cross.{f[:-5]}" for f in os.listdir("src/Book/Cross") if f.endswith(".lean"))
    return laws, cross


def sample(laws, cross, seed=0):
    """The 5 largest laws, 20 laws drawn with a fixed seed, the 2 heaviest Cross shards."""
    size = lambda m: os.path.getsize(path_of(m))
    big = sorted(laws, key=size, reverse=True)[:5]
    rest = [m for m in laws if m not in big]
    drawn = random.Random(seed).sample(rest, min(20, len(rest)))
    heavy = sorted(cross, key=size, reverse=True)[:2]
    return big + drawn + heavy


def fit(rows):
    """Least-squares seconds = a + b * bytes."""
    n = len(rows)
    sx = sum(x for x, _ in rows)
    sy = sum(y for _, y in rows)
    sxx = sum(x * x for x, _ in rows)
    sxy = sum(x * y for x, y in rows)
    den = n * sxx - sx * sx
    b = (n * sxy - sx * sy) / den if den else 0.0
    return (sy - b * sx) / n, b


def project(log_rows, sizes):
    """Projected CPU seconds for modules of the given sizes, per kind ("L" laws,
    "C" Cross shards), from the measured rows of each kind. Returns
    ({kind: seconds}, peak MB measured)."""
    total = {}
    for kind in sizes:
        rows = [(int(r["bytes"]), float(r["seconds"])) for r in log_rows
                if r["ok"] == "1" and r["built"] == "1" and r["module"].split(".")[-1].startswith(kind)]
        a, b = fit(rows) if len(rows) > 1 else (rows[0][1] if rows else 0.0, 0.0)
        total[kind] = sum(max(a + b * s, 0.0) for s in sizes[kind])
    peak = max((int(r["peak_mb"]) for r in log_rows if r["built"] == "1"), default=0)
    return total, peak


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("modules", nargs="*")
    ap.add_argument("--all", action="store_true", help="build the whole book")
    ap.add_argument("--sample", action="store_true", help="build the measurement sample")
    ap.add_argument("--project", action="store_true", help="project a full build from the log")
    ap.add_argument("--lake", default="lake", help="the build command (for tests)")
    a = ap.parse_args(argv)
    if a.project:
        laws, cross = book_modules()
        with open(LOG) as f:
            log_rows = list(csv.DictReader(f))
        total, peak = project(log_rows, {"L": [os.path.getsize(path_of(m)) for m in laws],
                                         "C": [os.path.getsize(path_of(m)) for m in cross]})
        print(f"projected: laws {total['L'] / 60:.0f} CPU-min, Cross {total['C'] / 60:.0f} CPU-min, "
              f"total {sum(total.values()) / 60:.0f} CPU-min; peak measured {peak} MB")
        return 0
    modules = a.modules
    if a.all:
        laws, cross = book_modules()
        modules = ["IlLaw"] + laws + cross
    elif a.sample:
        modules = sample(*book_modules())
    if not modules:
        ap.error("name modules, or use --all, --sample or --project")
    code = build(modules, a.lake)
    if a.all and code == 0:
        write_proof(len(closure(modules)))
        print(f"proved: wrote {PROOF}; commit it")
    return code


if __name__ == "__main__":
    sys.exit(main())
