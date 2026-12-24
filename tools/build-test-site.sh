#!/usr/bin/env bash
# Cloudflare runs this before it publishes Heft's server (see "build" in wrangler.jsonc).
# For a branch it puts the app next to the server, so the branch has a link of its own to try it.
# For main it does nothing: the real app is on GitHub Pages.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
branch="${WORKERS_CI_BRANCH:-main}"
[ "$branch" = main ] && exit 0
# Cloudflare installs only the packages of worker/.
[ -d node_modules ] || npm ci --no-audit --no-fund
EXPO_PUBLIC_HEFT_SERVER=same HEFT_NAME="Heft ${branch##*/}" bash tools/export-web.sh
rm -rf worker/dictionary/site
cp -r dist worker/dictionary/site
