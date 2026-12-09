/-!
# IlLaw.Basic: core types for the Open Law Book in Lean

Each law or regulation of the Open Law Book (ספר החוקים הפתוח, Hebrew
Wikisource) is a plain Lean value: its text as provisions in document
order, its defined terms, its publication records, its anchors and its
cross-references, as the wiki markup tags them. Faults are data and the
checks are decidable functions; each generated module in `Book/` states
its law's faults and proves them with `decide`, so the kernel confirms
every count in `results/`. Core Lean only, no Mathlib.

The design follows `lean-canadian-law` (which follows Lexifina's
`lean-us-law`): a reference carries the position its target should
hold in the list it must be found in, and the check is one list
lookup and one string comparison per reference.
-/

namespace IlLaw

/-- A list of strings cut into buckets of `width`, so that looking up
    entry `p` walks at most the bucket list and one bucket: entry `p` is at
    position `p % width` of bucket `p / width`. The corpus key index and
    each law's anchors are stored this way; with buckets of about the
    square root of the length, a lookup walks tens of cells, not thousands. -/
structure Table where
  width : Nat
  buckets : List (List String)
  deriving Repr

/-- Entry `p` of the table, if there is one. -/
def Table.get? (t : Table) (p : Nat) : Option String :=
  (t.buckets[p / t.width]?).bind (·[p % t.width]?)

/-- The entries in order. -/
def Table.toList (t : Table) : List String := t.buckets.flatten

/-- What a provision is.
    - `preamble`: the text before the first heading or section.
    - `division`: a part, chapter, sign or schedule heading (`{{ח:קטעK}}`).
    - `clause`: a numbered section (`{{ח:סעיף}}`) or an item (`{{ח:סעיף*}}`).
    - `row`: an anchored table row (`<tr id="...">`).
    - `signatures`: the date of adoption and the signatures. -/
inductive Kind where
  | preamble
  | division
  | clause
  | row
  | signatures
  deriving Repr, DecidableEq

/-- One provision: its kind, its anchor ("" when it has none), its number,
    its heading, the amendment note the wiki records for it ("תיקון: ..."),
    and its plain text, one sub-item per line with its label. -/
structure Provision where
  kind : Kind
  anchor : String
  number : String
  heading : String
  amendment : String
  text : String
  deriving Repr

/-- A defined term: as written, its match key (no leading ה, maqaf as a
    space), and the anchor of the provision that defines it. -/
structure Definition where
  term : String
  key : String
  site : String
  deriving Repr

/-- A publication record in Reshumot (`{{ח:תיבה}}`): the citation, the
    label (the law's name or "תיקון"), and the link to the official PDF. -/
structure Publication where
  citation : String
  label : String
  url : String
  deriving Repr

/-- One law.
    - `key`: the Wikisource page title, the name other laws cite it by.
    - `title`: the full title from `{{ח:כותרת}}`, with the year.
    - `year`: the Gregorian year at the end of the title, if any.
    - `revision`: the Wikisource revision the text was taken from.
    - `anchors`: every anchor the page defines, in order, each once:
      "סעיף N" for each `{{ח:סעיף|N}}`, the first parameter of each
      `{{ח:קטעK}}` heading ("פרק ב", "תוספת 1"), each `עוגן=` and each
      `id=`. Stored as a `Table`.
    - `internalRefs`: `{{ח:פנימי|A}}` as (site, anchor, position): the
      citing anchor, the anchor cited (a subsection reference such as
      "סעיף 5(ב)" cites "סעיף 5"), and its position in `anchors`, or
      the number of anchors when absent.
    - `externalRefs`: `{{ח:חיצוני|LAW}}` as (site, law key, key number)
      in the corpus key index. A site is the label of the citing
      section, or "פתיח" before the first section.
    - `provisions`, `definitions`, `publications`: the document. -/
structure Law where
  key : String
  title : String
  year : Option Nat
  revision : Nat
  anchors : Table
  internalRefs : List (String × String × Nat)
  externalRefs : List (String × String × Nat)
  provisions : List Provision
  definitions : List Definition
  publications : List Publication
  deriving Repr

/-- Internal references whose cited anchor is not in this law:
    the anchor number carried must hold exactly the anchor cited. -/
def internalFaults (l : Law) : List (String × String) :=
  l.internalRefs.filterMap fun r =>
    if l.anchors.get? r.2.2 == some r.2.1 then none else some (r.1, r.2.1)

/-- External references whose cited law is not in the corpus key index:
    the key number carried must hold exactly the law cited. -/
def externalFaults (keys : Table) (l : Law) : List (String × String) :=
  l.externalRefs.filterMap fun r =>
    if keys.get? r.2.2 == some r.2.1 then none else some (r.1, r.2.1)

/-- A reference from one law to an anchor of another
    (`{{ח:חיצוני|LAW#סעיף N}}`): (site, target law, anchor, position).
    The target is the law value itself, so the check reads the
    target's own anchor list. -/
abbrev CrossRef := String × Law × String × Nat

/-- Cross-law references whose cited anchor is not in the cited law. -/
def crossFaults (refs : List CrossRef) : List (String × String × String) :=
  refs.filterMap fun r =>
    if r.2.1.anchors.get? r.2.2.2 == some r.2.2.1 then none
    else some (r.1, r.2.1.key, r.2.2.1)

/-- A definition borrowed from another law ("”עובד“ – כהגדרתו בחוק X"):
    (site, cited law, match key, position). The position must hold a
    definition of the cited law with exactly that key. -/
abbrev BorrowRef := String × Law × String × Nat

/-- Borrowed definitions whose term is not among the cited law's
    definitions: (site, cited law, match key). -/
def borrowFaults (refs : List BorrowRef) : List (String × String × String) :=
  refs.filterMap fun r =>
    if (r.2.1.definitions[r.2.2.2]?).map (·.key) == some r.2.2.1 then none
    else some (r.1, r.2.1.key, r.2.2.1)

end IlLaw
