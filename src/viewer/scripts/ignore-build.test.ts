import { afterAll, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// A throwaway repository with the viewer as one folder beside other code, so the test
// does not depend on this repository's history (a squash, rebase or shallow clone).
const repo = mkdtempSync(join(tmpdir(), "ignore-build-"));
const viewer = join(repo, "viewer");
mkdirSync(viewer);
afterAll(() => rmSync(repo, { recursive: true, force: true }));

const git = (...args: string[]) =>
  spawnSync("git", ["-C", repo, "-c", "user.name=test", "-c", "user.email=test@example.invalid", "-c", "commit.gpgsign=false", ...args], {
    encoding: "utf8",
  }).stdout.trim();
const commit = (file: string, text: string) => {
  writeFileSync(join(repo, file), text);
  git("add", "-A");
  git("commit", "-q", "-m", file);
  return git("rev-parse", "HEAD");
};
git("init", "-q");
const first = commit("viewer/page.tsx", "1");
const toolsOnly = commit("tools.py", "1");
const viewerChange = commit("viewer/page.tsx", "2");

const run = (env: Record<string, string>) =>
  spawnSync("sh", [join(import.meta.dir, "ignore-build.sh")], { cwd: viewer, env: { ...process.env, ...env } }).status;

test("skips a commit that changes nothing in the viewer", () => {
  expect(run({ VERCEL_GIT_PREVIOUS_SHA: first, VERCEL_GIT_COMMIT_SHA: toolsOnly })).toBe(0);
});

test("builds a commit that changes the viewer", () => {
  expect(run({ VERCEL_GIT_PREVIOUS_SHA: toolsOnly, VERCEL_GIT_COMMIT_SHA: viewerChange })).toBe(1);
});

test("builds when there is no previous commit or it is unknown", () => {
  expect(run({ VERCEL_GIT_PREVIOUS_SHA: "", VERCEL_GIT_COMMIT_SHA: viewerChange })).toBe(1);
  expect(run({ VERCEL_GIT_PREVIOUS_SHA: "0000000000000000000000000000000000000000", VERCEL_GIT_COMMIT_SHA: viewerChange })).toBe(1);
});
