#!/bin/sh
# refresh-matt-skills.sh <tag>: merge a release of the upstream skills repository into the bundled
# skills, three-way per file from each skill's base in plugins/forge-sdlc/UPSTREAM.lock.
#
# Clean hunks are applied, overlapping ones are left as conflict markers in the file, and each
# merged skill's base in the lock is rewritten to <tag>. Nothing is staged or committed: review
# `git diff` and commit by hand. The upstream text is read from a clone (the lock's `repo:`,
# fetched into a temp dir) or, offline, from the local clone named by MATT_SKILLS_SRC; no second
# copy of upstream is kept in the repository.
#
# Exit 0 a clean merge, 1 a merge that left conflicts, 2 bad usage, an unknown tag, a dirty
# bundle, or any other refusal (nothing is written then).
set -eu

PROG=refresh-matt-skills.sh
die() {
  printf '%s: %s\n' "$PROG" "$1" >&2
  exit 2
}

[ "$#" -eq 1 ] || die "usage: $PROG <tag>   (MATT_SKILLS_SRC=<local clone> for an offline run)"
TAG=$1

ROOT=$(cd "$(dirname "$0")/.." && pwd -P)
PLUGIN=plugins/forge-sdlc
LOCK=$ROOT/$PLUGIN/UPSTREAM.lock
[ -f "$LOCK" ] || die "no $PLUGIN/UPSTREAM.lock under $ROOT"

TMP=
cleanup() { [ -z "$TMP" ] || rm -rf "$TMP"; }
trap cleanup EXIT
trap 'exit 2' HUP INT TERM
TMP=$(mktemp -d "${TMPDIR:-/tmp}/refresh-matt-skills.XXXXXX")

# The source: a local clone, read only, or a fresh clone of the lock's repo.
if [ -n "${MATT_SKILLS_SRC:-}" ]; then
  SRC=$MATT_SKILLS_SRC
  [ -e "$SRC/.git" ] || die "MATT_SKILLS_SRC is not a git clone: $SRC"
else
  REPO=$(sed -n 's/^repo:[[:space:]]*//p' "$LOCK" | head -n 1)
  [ -n "$REPO" ] || die "UPSTREAM.lock has no repo: line"
  SRC=$TMP/clone
  git clone --quiet --filter=blob:none --no-checkout "https://$REPO.git" "$SRC" ||
    die "could not clone https://$REPO.git (set MATT_SKILLS_SRC to a local clone to run offline)"
fi

# A release tag only: a sha or a branch is no pin.
git -C "$SRC" rev-parse --verify --quiet "refs/tags/$TAG" >/dev/null || die "not a release tag of the source: $TAG"
SHA=$(git -C "$SRC" rev-parse --verify --quiet "refs/tags/$TAG^{commit}") || die "tag $TAG names no commit"

# A merge starts from a known state: the bundle and the lock as committed.
DIRTY=$(git -C "$ROOT" status --porcelain --untracked-files=all -- "$PLUGIN/UPSTREAM.lock" "$PLUGIN/upstream" "$PLUGIN/skills") ||
  die "$ROOT is not a git repository"
[ -z "$DIRTY" ] || die "the bundle is dirty: commit or stash the changes under $PLUGIN/upstream, $PLUGIN/skills and UPSTREAM.lock first"
