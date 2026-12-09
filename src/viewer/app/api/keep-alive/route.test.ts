import { afterEach, expect, test } from "bun:test";

import { GET } from "./route";

const call = (auth?: string) =>
  GET(new Request("http://localhost/api/keep-alive", auth ? { headers: { authorization: auth } } : {}));

afterEach(() => {
  delete process.env.CRON_SECRET;
});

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
  const body = (await res.json()) as { ok: boolean; pageid: number };
  expect(body.ok).toBe(true);
  expect(body.pageid).toBeGreaterThan(0);
});
