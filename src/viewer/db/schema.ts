// The schema of data/raw/explorer.db, written by tools/export_db.py and read here only.
// Regenerate after an export change: bunx drizzle-kit pull, then copy db/pulled/schema.ts here.
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const law = sqliteTable("law", {
	pageid: integer().primaryKey(),
	pageTitle: text("page_title").notNull(),
	displayTitle: text("display_title").notNull(),
	year: integer(),
	revid: integer().notNull(),
	timestamp: text().notNull(),
	provisions: integer().notNull(),
	cites: integer().notNull(),
	citedBy: integer("cited_by").notNull(),
	faultsInternal: integer("faults_internal").notNull(),
	faultsExternal: integer("faults_external").notNull(),
	faultsCross: integer("faults_cross").notNull(),
	faultsBorrowed: integer("faults_borrowed").notNull(),
});

export const provision = sqliteTable("provision", {
	pageid: integer().notNull(),
	ordinal: integer().notNull(),
	kind: text().notNull(),
	anchor: text().notNull(),
	number: text().notNull(),
	heading: text().notNull(),
	amendment: text().notNull(),
	text: text().notNull(),
},
(table) => [uniqueIndex("provision_law").on(table.pageid, table.ordinal),
]);

export const fault = sqliteTable("fault", {
	pageid: integer().notNull(),
	kind: text().notNull(),
	site: text().notNull(),
	ordinal: integer(),
	targetLaw: text("target_law").notNull(),
	targetPageid: integer("target_pageid"),
	targetAnchor: text("target_anchor").notNull(),
	shown: text().notNull(),
},
(table) => [index("fault_law").on(table.pageid),
]);

export const citation = sqliteTable("citation", {
	fromPageid: integer("from_pageid").notNull(),
	toPageid: integer("to_pageid").notNull(),
	refs: integer().notNull(),
},
(table) => [index("citation_to").on(table.toPageid),
uniqueIndex("citation_from").on(table.fromPageid, table.toPageid),
]);

export const publication = sqliteTable("publication", {
	pageid: integer().notNull(),
	ordinal: integer().notNull(),
	citation: text().notNull(),
	label: text().notNull(),
	url: text().notNull(),
},
(table) => [index("publication_law").on(table.pageid, table.ordinal),
]);

export const topCited = sqliteTable("top_cited", {
	rank: integer().primaryKey(),
	pageid: integer().notNull(),
});

export const meta = sqliteTable("meta", {
	key: text().primaryKey(),
	value: text().notNull(),
});

