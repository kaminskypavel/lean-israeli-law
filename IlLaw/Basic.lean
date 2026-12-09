/-!
# IlLaw.Basic: core types for the Open Law Book in Lean

Each law or regulation of the Open Law Book (ספר החוקים הפתוח, Hebrew
Wikisource) is a plain Lean value: its section labels and its
cross-references, as the wiki markup tags them. Faults are data and
the checks are decidable functions; the generated shards in `Gen/`
state each law's faults and prove them with `decide`, so the kernel
confirms every count in `results/`. Core Lean only, no Mathlib.

The design follows `lean-canadian-law` (which follows Lexifina's
`lean-us-law`): a reference carries the position its target should
hold in the list it must be found in, and the check is one list
lookup and one string comparison per reference.
-/

namespace IlLaw

/-- One law as structural data.
    - `key`: the Wikisource page title, the name other laws cite it by.
    - `title`: the full title from `{{ח:כותרת}}`, with the year.
    - `anchors`: every anchor the page defines, in order, each once:
      "סעיף N" for each `{{ח:סעיף|N}}`, the first parameter of each
      `{{ח:קטעK}}` heading ("פרק ב", "תוספת 1"), and each `עוגן=`.
    - `internalRefs`: `{{ח:פנימי|A}}` as (site, anchor, position): the
      citing anchor, the anchor cited (a subsection reference such as
      "סעיף 5(ב)" cites "סעיף 5"), and its position in `anchors`, or
      `anchors.length` when absent.
    - `externalRefs`: `{{ח:חיצוני|LAW}}` as (site, law key, position)
      in the corpus key index. A site is the label of the citing
      section, or "פתיח" before the first section. -/
structure Law where
  key : String
  title : String
  anchors : List String
  internalRefs : List (String × String × Nat)
  externalRefs : List (String × String × Nat)
  deriving Repr

/-- Internal references whose cited anchor is not in this law:
    the position carried must hold exactly the anchor cited. -/
def internalFaults (l : Law) : List (String × String) :=
  l.internalRefs.filterMap fun r =>
    if l.anchors[r.2.2]? == some r.2.1 then none else some (r.1, r.2.1)

/-- External references whose cited law is not in the corpus index
    (titles and redirects of every page that opens with `{{ח:התחלה}}`). -/
def externalFaults (keys : List String) (l : Law) : List (String × String) :=
  l.externalRefs.filterMap fun r =>
    if keys[r.2.2]? == some r.2.1 then none else some (r.1, r.2.1)

/-- A reference from one law to an anchor of another
    (`{{ח:חיצוני|LAW#סעיף N}}`): (site, target law, anchor, position).
    The target is the law value itself, so the check reads the
    target's own anchor list. -/
abbrev CrossRef := String × Law × String × Nat

/-- Cross-law references whose cited anchor is not in the cited law. -/
def crossFaults (refs : List CrossRef) : List (String × String × String) :=
  refs.filterMap fun r =>
    if r.2.1.anchors[r.2.2.2]? == some r.2.2.1 then none
    else some (r.1, r.2.1.key, r.2.2.1)

end IlLaw
