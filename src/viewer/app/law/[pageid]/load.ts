import { cache } from "react";

import { queryLaw, queryLawRow } from "@/db/queries";
import { loadKnown } from "@/lib/ids";
import { KNOWN_IDS } from "@/lib/known-ids";

// One query per request, shared by the page, its metadata and its card.
export const getLaw = cache((segment: string) => loadKnown(segment, KNOWN_IDS, queryLaw));
export const getLawRow = cache((segment: string) => loadKnown(segment, KNOWN_IDS, queryLawRow));
