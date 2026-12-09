"""Upload data/raw/explorer.db to Turso as a new read-only database.

It refuses unless the database came from the committed, proved run: a clean
working tree, meta stats equal to data/results/summary.json, the meta digest
equal to the checked-out src/Book and data/results, a green `build` run on
GitHub for HEAD, and no leftover journal beside the file. Then it creates a
new database (Turso cannot shrink one, so every refresh is a new database),
mints a read-only token, and prints the two values for the Vercel environment.
It never deletes a database and never writes to Vercel.

  uv run tools/upload_db.py --check     # report readiness only
  uv run tools/upload_db.py             # check, then create the database
"""
import argparse
import datetime
import json
import os
import subprocess
import sys

import export_db
from generate import BOOK, RESULTS
from generate import EXPLORER_DB as DB

SUMMARY = f"{RESULTS}/summary.json"


def check_ready(meta, summary, digest, tree_clean, ci_green, journal_bytes):
    """Every reason to refuse the upload; an empty list means ready."""
    reasons = []
    stats = {k: v for k, v in meta.items() if k != "digest"}
    for key in sorted(set(stats) | set(summary)):
        if stats.get(key) != summary.get(key):
            reasons.append(f"stats differ from {SUMMARY} at {key}: {stats.get(key)} != {summary.get(key)}")
    if meta.get("digest") != digest:
        reasons.append("the database came from another run: its digest differs from src/Book and data/results")
    if not tree_clean:
        reasons.append("the working tree is not clean")
    if not ci_green:
        reasons.append("no successful CI build run for HEAD on GitHub")
    if journal_bytes:
        reasons.append(f"a {journal_bytes}-byte journal sits beside {DB}; close every reader and regenerate")
    return reasons


def run(*cmd):
    return subprocess.run(cmd, check=True, capture_output=True, text=True).stdout.strip()


def gather():
    head = run("git", "rev-parse", "HEAD")
    try:
        runs = json.loads(run("gh", "run", "list", "--workflow", "build.yml", "--commit", head,
                              "--status", "success", "--json", "databaseId"))
    except subprocess.CalledProcessError:  # not pushed yet, or the workflow is unknown to GitHub
        runs = []
    try:
        journal_bytes = os.path.getsize(DB + "-wal")
    except FileNotFoundError:
        journal_bytes = 0
    with open(SUMMARY) as f:
        summary = json.load(f)
    return head, dict(meta=export_db.read_meta(DB), summary=summary,
                      digest=export_db.output_digest([BOOK, RESULTS]),
                      tree_clean=run("git", "status", "--porcelain") == "", ci_green=bool(runs),
                      journal_bytes=journal_bytes)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true", help="report readiness, upload nothing")
    args = ap.parse_args()
    head, inputs = gather()
    reasons = check_ready(**inputs)
    for r in reasons:
        print("refused:", r, file=sys.stderr)
    if reasons:
        return 1
    if args.check:
        print("ready to upload", head[:7])
        return 0
    name = f"law-{datetime.date.today():%Y%m%d}-{head[:7]}"
    subprocess.run(["turso", "db", "create", name, "--from-file", DB], check=True)
    url = run("turso", "db", "show", name, "--url")
    token = run("turso", "db", "tokens", "create", name, "--read-only")
    print(f"\nTURSO_DATABASE_URL={url}\nTURSO_AUTH_TOKEN={token}\n")
    print("Set both in Vercel (preview first), redeploy with the ignored build step turned off,\n"
          "check the site, then delete the database from the refresh before the previous one.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
