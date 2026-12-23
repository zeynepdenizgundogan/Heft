#!/usr/bin/env bash
# Fails if a book, audio or archive file is tracked by git. The repo is public.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
found=$(git ls-files | grep -Ei '\.(pdf|epub|zip|mp3|m4a|m4b|aac|wav|flac|ogg|opus|aiff)$' || true)
if [ -n "$found" ]; then
  echo "Personal files must not be in the repo:"
  echo "$found"
  exit 1
fi
echo "No personal files are tracked."
