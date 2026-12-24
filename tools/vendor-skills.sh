#!/usr/bin/env bash
# Copies selected, pinned skills into .claude/. Nothing from these repos is executed.
set -euo pipefail
root=$(git rev-parse --show-toplevel); tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
vendor() { # repo commit target-dir paths...
  local repo=$1 sha=$2 dest="$root/.claude/$3" dir; dir=$(mktemp -d "$tmp/XXXXXX"); shift 3
  git init -q "$dir"
  git -C "$dir" remote add origin "https://github.com/$repo"
  git -C "$dir" fetch -q --depth 1 --filter=blob:none origin "$sha"
  git -C "$dir" sparse-checkout set --no-cone /LICENSE /NOTICE "$@"
  git -C "$dir" checkout -q FETCH_HEAD
  mkdir -p "$dest" "$root/.claude/licenses"
  for p in "$@"; do rm -rf "$dest/$(basename "$p")"; cp -R "$dir/$p" "$dest/"; done
  if [ -f "$dir/LICENSE" ]; then cp "$dir/LICENSE" "$root/.claude/licenses/${repo//\//-}.txt"; fi
  if [ -f "$dir/NOTICE" ]; then cp "$dir/NOTICE" "$root/.claude/licenses/${repo//\//-}-NOTICE.txt"; fi
}
vendor multica-ai/andrej-karpathy-skills 2c606141936f1eeef17fa3043a72095b4765b9c2 skills \
  skills/karpathy-guidelines
vendor obra/superpowers 522986dabe61efd8bee711a6ffe30df679cf6195 skills \
  skills/writing-plans skills/executing-plans skills/test-driven-development \
  skills/systematic-debugging skills/verification-before-completion skills/requesting-code-review
vendor mattpocock/skills 6634aff3416b6cd9cc6ac825ab68349096ff35eb skills \
  skills/engineering/codebase-design skills/engineering/domain-modeling \
  skills/engineering/code-review skills/productivity/handoff \
  skills/productivity/grill-me skills/productivity/grilling
vendor affaan-m/everything-claude-code e742e243f7cd73ce93a1132b435853f3d35e076c skills \
  skills/react-native-patterns skills/typescript-patterns skills/react-testing \
  skills/react-performance skills/accessibility skills/e2e-testing
vendor affaan-m/everything-claude-code e742e243f7cd73ce93a1132b435853f3d35e076c rules \
  rules/react-native
vendor nextlevelbuilder/ui-ux-pro-max-skill 8b5fb8cac306bca82d2842e99231f3ff561955ef skills \
  .claude/skills/ui-ux-pro-max
vendor JuliusBrussee/caveman 95227c7c981aa64e97c2398cb3d704e2612fe4b7 skills \
  skills/caveman
vendor vercel-labs/agent-browser 4afc37cda839e2b6c6811c8967cfea98e8193492 skills \
  skills/agent-browser
vendor vercel-labs/skills cf40f6eb937e8ec9212250622e95d59b276f6802 skills \
  skills/find-skills
vendor github/awesome-copilot 72b50b3a8e3730d0d4f715cb8202740894414f74 skills \
  skills/anti-ui-slop
vendor vercel-labs/agent-skills 18e8440f8e9eebe072fe1617bf19af957e942a97 skills \
  skills/web-design-guidelines
vendor anthropics/skills 719bc4d770751e89b8937629f83a2f87bcdef070 skills \
  skills/canvas-design
vendor OthmanAdi/planning-with-files 82adfce16fc17cafae3b4c1d6999208fe8645a7c skills \
  skills/planning-with-files
vendor nidhinjs/prompt-master b9f82f6173b93bc6a2663c131262aa49150ca045 skills/prompt-master \
  SKILL.md references
vendor heydamir/unslop 7b01aa91a3f0074dadc00d6d4b3d098ab12dcbfd skills \
  skills/unslop
rm -rf "$root/.claude/skills/ui-ux-pro-max/scripts/tests"
