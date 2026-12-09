// Before `next dev` and `next build`: write the title search index (served as a static
// file) and the known page ids (compiled into the server, so an unknown id is refused
// without a database query).
import { mkdirSync, writeFileSync } from "node:fs";

import { getTitles } from "../db/queries";

const titles = await getTitles();
mkdirSync("public", { recursive: true });
mkdirSync("generated", { recursive: true });
writeFileSync("public/titles.json", JSON.stringify(titles));
writeFileSync("generated/ids.json", JSON.stringify(titles.map(([id]) => id)));
console.log(`index: ${titles.length} laws`);
