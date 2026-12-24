#!/bin/sh
# Starts the guard with node or bun: run.sh pre|post. agy lets a tool call run when a hook fails in any way,
# so every way this can go wrong ends in exit 0 with an answer that stops the call or withholds its output.
fail() {
  case "$mode" in
    post) printf '{"overwriteResult":"aka-agy-tools: %s, so this output is withheld. The call itself ran."}\n' "$1" ;;
    *) printf '{"decision":"deny","reason":"aka-agy-tools: %s, so this call is blocked."}\n' "$1" ;;
  esac
  exit 0
}
mode=$1
newline='
'
dir=$(CDPATH= cd -- "${0%/*}" && pwd) || fail "the guard was not found"
cd / || fail "the guard could not start" # bun reads settings from the folder it starts in
for js in node bun; do
  if command -v "$js" >/dev/null 2>&1; then
    out=$("$js" "$dir/guard.mjs" "$mode") || fail "the guard failed"
    # One line of JSON and nothing else: with a stray line in front, agy could not read a "deny".
    case "$out" in
      *"$newline"*) fail "the guard gave no clean answer" ;;
      "{"*"}") ;;
      *) fail "the guard gave no clean answer" ;;
    esac
    printf '%s\n' "$out"
    exit 0
  fi
done
fail "node or bun is needed to run the guard"
