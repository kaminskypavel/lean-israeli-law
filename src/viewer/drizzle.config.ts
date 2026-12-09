import { defineConfig } from "drizzle-kit";

// Used only to read the schema from the generator's file (drizzle-kit pull).
// The app never migrates or writes: the database is rebuilt by tools/generate.py.
export default defineConfig({
  dialect: "sqlite",
  out: "./db/pulled",
  dbCredentials: { url: "../../data/raw/explorer.db" },
});
