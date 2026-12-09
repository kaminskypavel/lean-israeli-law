import { afterAll, afterEach, expect, test } from "bun:test";
import { createClient } from "@libsql/client";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// A one-row database of its own, so the test runs on a clean checkout without the
// generated one. db/client.ts reads the URL when it is first imported.
const dir = mkdtempSync(join(tmpdir(), "keep-alive-"));
const url = `file:${join(dir, "test.db")}`;
const setup = createClient({ url });
await setup.executeMultiple("CREATE TABLE law (pageid INTEGER PRIMARY KEY); INSERT INTO law VALUES (279);");
setup.close();
process.env.TURSO_DATABASE_URL = url;
const { GET } = await import("./route");

const call = (auth?: string) =>
  GET(new Request("http://localhost/api/keep-alive", auth ? { headers: { authorization: auth } } : {}));

afterEach(() => {
  delete process.env.CRON_SECRET;
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

test("refuses a request without the secret", async () => {
  process.env.CRON_SECRET = "s3cret-for-the-test";
  expect((await call()).status).toBe(401);
  expect((await call("Bearer wrong")).status).toBe(401);
});

test("refuses everything when no secret is configured", async () => {
  expect((await call("Bearer undefined")).status).toBe(401);
});

test("runs a one-row query with the secret", async () => {
  process.env.CRON_SECRET = "s3cret-for-the-test";
  const res = await call("Bearer s3cret-for-the-test");
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true, pageid: 279 });
});
