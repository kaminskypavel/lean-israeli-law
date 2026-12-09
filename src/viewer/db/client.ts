import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";

// Locally a file: URL to the generator's output; on Vercel the Turso URL and a read-only token.
const client = createClient({
  url: process.env.TURSO_DATABASE_URL ?? "file:../../data/raw/explorer.db",
  authToken: process.env.TURSO_AUTH_TOKEN || undefined,
});

export const db = drizzle({ client });
