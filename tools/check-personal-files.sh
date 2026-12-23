#!/usr/bin/env bash
# Fails if a book, audio or archive file is tracked by git. The repo is public.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
# -z keeps names such as "Übung.pdf" readable. Without it git escapes and quotes them.
found=$(git ls-files -z | tr '\0' '\n' |
  grep -Ei '\.(pdf|epub|mobi|azw3|zip|rar|7z|mp3|m4a|m4b|aac|wav|flac|ogg|opus|aiff?|wma|caf|amr)$' || true)
if [ -n "$found" ]; then
  echo "Personal files must not be in the repo:"
  echo "$found"
  exit 1
fi
echo "No personal files are tracked."
