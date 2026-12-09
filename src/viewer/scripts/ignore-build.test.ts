import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";

const git = (...args: string[]) => spawnSync("git", args, { encoding: "utf8" }).stdout.trim();
// commits on this branch: the export commit touched only tools/ and tests/; the scaffold commit added src/viewer
const toolsOnly = git("log", "--format=%H", "-1", "--", "../../tools/export_db.py");
const scaffold = git("log", "--format=%H", "--diff-filter=A", "-1", "--", "next.config.ts");

const run = (env: Record<string, string>) =>
  spawnSync("sh", ["scripts/ignore-build.sh"], { env: { ...process.env, ...env } }).status;

test("skips a commit that changes nothing in the viewer", () => {
  expect(run({ VERCEL_GIT_PREVIOUS_SHA: `${toolsOnly}~1`, VERCEL_GIT_COMMIT_SHA: toolsOnly })).toBe(0);
});

test("builds a commit that changes the viewer", () => {
  expect(run({ VERCEL_GIT_PREVIOUS_SHA: `${scaffold}~1`, VERCEL_GIT_COMMIT_SHA: scaffold })).toBe(1);
});

test("builds when there is no previous commit or it is unknown", () => {
  expect(run({ VERCEL_GIT_PREVIOUS_SHA: "", VERCEL_GIT_COMMIT_SHA: scaffold })).toBe(1);
  expect(run({ VERCEL_GIT_PREVIOUS_SHA: "0000000000000000000000000000000000000000", VERCEL_GIT_COMMIT_SHA: scaffold })).toBe(1);
});
