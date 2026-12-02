#!/usr/bin/env bash
# PostToolUse (Edit|Write): lint the edited .ts file. Errors → exit 2 (fed back to Claude to fix now);
# warnings → a non-blocking note.
command -v jq >/dev/null || { echo "lint hook: jq is not installed, edited files are NOT being linted" >&2; exit 1; }
f=$(jq -r '.tool_input.file_path // empty')
case "$f" in
  */node_modules/*) exit 0 ;;
  *.ts) ;;
  *) exit 0 ;;
esac
[ -f "$f" ] || exit 0
cd "$(dirname "$0")/../.." || exit 0
out=$(npx eslint --no-color --no-warn-ignored "$f" 2>&1)
status=$?
if [ $status -ne 0 ]; then
  echo "$out" >&2
  exit 2
fi
if [ -n "$out" ]; then
  jq -n --arg m "ESLint warnings in $f (fix if you introduced them):
$out" '{hookSpecificOutput: {hookEventName: "PostToolUse", additionalContext: $m}}'
fi
exit 0
