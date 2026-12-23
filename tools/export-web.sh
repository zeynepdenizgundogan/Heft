#!/usr/bin/env bash
# Builds the web preview into dist/, laid out for GitHub Pages.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
EXPO_NO_TELEMETRY=1 npx expo export --platform web --output-dir dist
node tools/make-installable.mjs
# GitHub Pages serves 404.html for unknown paths. The app then routes by URL,
# so reloading a deep link such as /reader/... works.
cp dist/index.html dist/404.html
