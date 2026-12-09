import ids from "@/generated/ids.json";

/** Every law's page id, written by scripts/build-index.ts before dev and build. */
export const KNOWN_IDS: ReadonlySet<number> = new Set(ids);
