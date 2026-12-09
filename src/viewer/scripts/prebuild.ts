// Before `next dev` and `next build`: write the title search index (served as a static
// file), the known page ids (compiled into the server, so an unknown id is refused
// without a database query), and the guilloche linework the frame uses.
import { mkdirSync, writeFileSync } from "node:fs";

import { getTitles } from "../db/queries";
import { bandSvg, rosetteSvg } from "../lib/guilloche";

const TEAL = "#1f4f52";
const titles = await getTitles();
mkdirSync("public", { recursive: true });
mkdirSync("generated", { recursive: true });
writeFileSync("public/titles.json", JSON.stringify(titles));
writeFileSync("generated/ids.json", JSON.stringify(titles.map(([id]) => id)));
writeFileSync("public/band.svg", bandSvg(1200, 28, 9, TEAL));
writeFileSync("public/masthead.svg", bandSvg(1200, 72, 16, TEAL, true));
writeFileSync("public/rosette.svg", rosetteSvg(600, TEAL));
console.log(`prebuild: ${titles.length} laws`);
