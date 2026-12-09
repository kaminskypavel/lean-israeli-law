import IlLaw.Basic

/-! Small laws that pin down what the checks in `IlLaw.Basic` accept and reject. -/

namespace IlLaw.Examples
open IlLaw

/-- A law with two sections; section 2 cites section 1 and a missing section 9. -/
def lawX : Law where
  key := "חוק X"
  title := "חוק X, התשפ״ז–2026"
  year := some 2026
  revision := 1
  anchors := ["סעיף 1", "סעיף 2"]
  internalRefs := [("סעיף 2", "סעיף 1", 0), ("סעיף 2", "סעיף 9", 2)]
  externalRefs := []
  provisions := [
    ⟨.clause, "סעיף 1", "1", "הגדרות", "", "בחוק זה –\n”עובד“ – מי שמועסק בשכר;"⟩,
    ⟨.clause, "סעיף 2", "2", "תחולה", "", "כאמור בסעיף 1 ובסעיף 9."⟩
  ]
  definitions := [⟨"עובד", "עובד", "סעיף 1"⟩]
  publications := []

example : internalFaults lawX = [("סעיף 2", "סעיף 9")] := by decide +kernel

/-- The cited law defines the borrowed term at the position given. -/
example : borrowFaults [("סעיף 1", lawX, "עובד", 0)] = [] := by decide +kernel

/-- The cited law has no such definition. -/
example : borrowFaults [("סעיף 1", lawX, "מעביד", 1)] = [("סעיף 1", "חוק X", "מעביד")] := by
  decide +kernel

/-- The term is defined, but not at the position given. -/
example : borrowFaults [("סעיף 1", lawX, "עובד", 1)] = [("סעיף 1", "חוק X", "עובד")] := by
  decide +kernel

end IlLaw.Examples
