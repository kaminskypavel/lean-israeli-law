#!/bin/sh
# Vercel's ignored build step, run from src/viewer: exit 0 skips the build, exit 1 builds.
# Build only when something under src/viewer changed since the last deployed commit, so
# Lean and Python commits do not redeploy (and do not empty the page cache). Build when
# there is no previous commit or git cannot compare the two.
[ -z "$VERCEL_GIT_PREVIOUS_SHA" ] && exit 1
git diff --quiet "$VERCEL_GIT_PREVIOUS_SHA" "${VERCEL_GIT_COMMIT_SHA:-HEAD}" -- . && exit 0
exit 1
