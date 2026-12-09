---
title: A kernel-proved fault must prove absence, and kernel string cost decides how
date: 2026-12-09
category: logic-errors
module: Lean fault checks (src/IlLaw/Basic.lean, src/Book/Index.lean, tools/generate.py)
problem_type: logic_error
component: data_model
symptoms:
  - A fault list accepted by decide +kernel showed only that the carried position held another name, not that the cited name was missing
  - Scanning the 6,204-key index for 284 external misses in one law ran over 12 minutes and past 9.7 GB before it was killed by hand
  - Deciding String's < over the index's 6,203 neighbor pairs passed 4.9 GB within 10 seconds
root_cause: logic_error
resolution_type: code_fix
severity: high
framework_version: lean 4.23.0
retire_when: "A Lean release after v4.23.0 changes how the kernel reduces String or String's decidable order; check the Lean release notes, then re-measure Book.Index alone with tools/build_serial.py"
tags: [lean4, decide-kernel, kernel-cost, absence-proof, sorted-index, string-compare, soundness]
---

# A kernel-proved fault must prove absence, and kernel string cost decides how

## Problem

The first fault checks followed the one-lookup pattern: each reference carries the position its target should hold, and the kernel checks that one cell. A miss there proves only that the cell holds something else. A generator bug that writes a wrong position would then publish a "proved" fault for a law, section or definition that exists.

## Symptoms

- A fault the kernel accepted could name a target that is present at another position.
- The obvious fix, a full scan, did not fit: one law with 284 external misses against the 6,204-key corpus index ran over 12 minutes and past 9.7 GB before it was killed by hand.
- The next fix, sorted neighbors compared with `String`'s `<`, passed 4.9 GB within 10 seconds on the index's 6,203 neighbor pairs, for the sortedness proof alone.

Both runs were stopped and left no log, so these two sets of figures cannot be reproduced from the repository.

## What Didn't Work

- **Scan the whole key index for each external miss.** Correct, but kernel string work is expensive: an estimate from the stopped runs puts it at roughly 10 KB of memory per character compared. Hebrew law names share long prefixes ("חוק ה..."), so hundreds of misses times thousands of keys times a dozen shared characters does not fit any runner.
- **Prove the index sorted by deciding `String`'s `<`.** The instance goes through `List.decidableLT` (`decidableLex` over the characters), which produces a proof-carrying `Decidable` rather than a plain `Bool`. In this build that blew up: a memory watchdog stopped the sortedness theorem alone past 4.9 GB.

## Solution

Pick the check by how many candidates a miss has (all in `src/IlLaw/Basic.lean` unless named):

- **Small lists** (one law's anchors, one law's definitions): a positional miss falls back to a scan. `internalFaults` and `crossFaults` use `Table.contains`; `borrowFaults` uses `List.any` over the cited law's definitions.
- **The corpus key index** (external references to other laws): `tools/generate.py` carries `bisect.bisect_left(keys, law)` for a miss, the place the law would sort. `Table.absentAt` checks that entry `p - 1` sorts before the name and entry `p` after it (two comparisons). `theorem keys_sorted : keys.sorted = true` in `src/Book/Index.lean` proves the index sorted once per build. Sorted plus bracketed means absent.
- **The comparator:** `strLt` compares character codes with `Nat.beq` and `Nat.blt`, a plain `Bool` function the kernel evaluates on its built-in numbers. Code-point order is also Python's string order, so the generator's `bisect` and the kernel agree.
- **Well-formed tables:** `Table.sorted` also checks the bucket shape (every bucket but the last holds exactly `width` entries, the last at most `width`). Without it, a short middle bucket makes `Table.get?` skip entries, and `absentAt` can "prove" an existing key absent. An adversarial review caught this, and the in-band marker below, after the first fix.
- **No in-band marker:** a carried position that neither holds nor brackets its law proves nothing. `externalFaults` reports such a law with a leading newline. No cited name has one (names are trimmed), so no generated fault statement can accept it.

Measured one module at a time with `tools/build_serial.py`:

| Module | Time | Peak memory |
|---|---|---|
| `Book.Index` (the sortedness proof; two runs) | 9.2 to 9.5 s | 3.4 to 3.5 GB |
| `Book.L465797` (284 external misses; the scan was killed at 12 min and 9.7 GB) | 2.4 s | 973 MB |
| `Book.L324251` (highest peak of all 6,204 laws) | 14.7 s | 5.1 GB |
| `Book.Cross.C012` (highest peak of the 40 Cross shards) | 9.5 s | 3.5 GB |

## Why This Works

Absence is a claim about every entry. A scan proves it at a cost of entries times shared prefix length per miss. A sorted index proves it with two comparisons per miss, after one linear sortedness proof that the build pays once. The kernel's cost is in reducing `List Char` comparisons, so two things decide the bill: how many characters the kernel walks, and whether each step is a `Bool` computation on numbers or a proof term built per step.

## Prevention

- Before calling a fault proved, state what the kernel actually checked. "This cell is not X" is not "X is absent".
- Measure kernel string work one module at a time, under a memory watchdog, before choosing a check. Never decide `String`'s `<` (or `List.lt`) at corpus scale in the kernel; write a `Bool` comparator on character codes.
- Let the generator supply witnesses (positions, sort neighbors) and let the kernel verify them cheaply, rather than having the kernel search.
- `src/IlLaw/Examples.lean` holds the regression checks: an unsorted table and a table with a short middle bucket are not `sorted`; a bracketed external miss is a fault; an unbracketed one is reported with the leading newline; a wrong-position internal or borrowed reference whose target exists elsewhere is not a fault.
- Larger modules raise the parallel build's memory need: the heaviest module now peaks at about 5 GB, so a runner that builds several heavy modules at once can run out of memory.

## Related Issues

- `src/IlLaw/Basic.lean` module header and the `strLt`, `Table.sorted` and `Table.absentAt` docstrings state the guarantee in brief.
- `README.md`, section "What the kernel checks", gives the reader-facing claim.
