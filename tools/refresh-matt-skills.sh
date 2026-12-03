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

set -f # no globbing: lock lines carry headings like `## Steps`

# The lock's entries: `<name>: <wrapped|shipped> <tag>@<sha> <upstream path> | <heading> | ...`.
ENTRIES=$TMP/entries
grep -Ev '^[[:space:]]*(#|$)|^repo:' "$LOCK" >"$ENTRIES" || true
[ -s "$ENTRIES" ] || die "UPSTREAM.lock lists no skill"

EMPTY=$TMP/empty
: >"$EMPTY"
REPORT=$TMP/report      # added, removed, kept and skipped files, one line each
CONFLICTS=$TMP/conflicts
APPLY=$TMP/apply        # <name> <folder> <base>: the skills to write back, once all are merged
: >"$REPORT"
: >"$CONFLICTS"
: >"$APPLY"

# The files under a folder, relative to it, one per line; none when the folder is absent.
files_in() {
  [ -d "$1" ] || return 0
  (cd "$1" && find . -type f | sed 's|^\./||')
}

# archive <sha> <path> <dest>: the upstream folder <path> as of <sha>, extracted into <dest>.
archive() {
  [ "$(git -C "$SRC" cat-file -t "$1:$2" 2>/dev/null)" = tree ] || return 1
  mkdir -p "$3"
  git -C "$SRC" archive --format=tar "$1:$2" | tar -x -C "$3"
}

# Stage and merge every skill in $TMP before anything in the repository is written, so a refusal
# leaves the bundle and the lock as they were.
while IFS= read -r line; do
  # shellcheck disable=SC2086 # split the line into its fields
  set -- $line
  [ "$#" -ge 4 ] || die "UPSTREAM.lock: an entry needs a kind, a base and a path: $1"
  name=${1%:}
  kind=$2
  base=$3
  where=$4
  case $kind in
    wrapped) folder=upstream ;;
    shipped) folder=skills ;;
    *) die "UPSTREAM.lock: $name: kind is wrapped or shipped, not $kind" ;;
  esac
  case $base in
    ?*@?*) ;;
    *) die "UPSTREAM.lock: $name: the base is <tag>@<sha>, not $base" ;;
  esac
  base_tag=${base%@*}
  base_sha=${base#*@}

  b=$TMP/base/$name
  t=$TMP/target/$name
  o=$TMP/out/$name
  rel_dir=$PLUGIN/$folder/$name
  archive "$base_sha" "$where" "$b" || die "$name: $where is not in its base $base"
  archive "$SHA" "$where" "$t" || die "$name: $where is not in $TAG"
  mkdir -p "$o"

  if [ ! -d "$ROOT/$rel_dir" ]; then
    # A skill new to the bundle: the release's folder as it is.
    cp -Rp "$t/." "$o/"
    printf 'added: %s\n' "$rel_dir" >>"$REPORT"
  else
    cp -Rp "$ROOT/$rel_dir/." "$o/"
    { files_in "$b"; files_in "$t"; files_in "$o"; } | sort -u >"$TMP/files"
    while IFS= read -r rel; do
      if [ -f "$t/$rel" ]; then
        if [ -f "$o/$rel" ]; then
          from=$b/$rel
          [ -f "$from" ] || from=$EMPTY
          rc=0
          git merge-file -q -L forge -L "$base_tag" -L "$TAG" "$o/$rel" "$from" "$t/$rel" || rc=$?
          if [ "$rc" -ge 128 ]; then die "git merge-file failed on $rel_dir/$rel"; fi
          if [ "$rc" -gt 0 ]; then printf '%s\n' "$rel_dir/$rel" >>"$CONFLICTS"; fi
        elif [ -f "$b/$rel" ]; then
          # Removed by forge: it stays removed; say so when upstream changed it.
          cmp -s "$b/$rel" "$t/$rel" ||
            printf 'skipped: %s (removed by forge, changed upstream)\n' "$rel_dir/$rel" >>"$REPORT"
        else
          mkdir -p "$(dirname "$o/$rel")"
          cp -p "$t/$rel" "$o/$rel"
          printf 'added: %s\n' "$rel_dir/$rel" >>"$REPORT"
        fi
      elif [ -f "$b/$rel" ] && [ -f "$o/$rel" ]; then
        # Removed upstream: gone when forge left it as it was, kept when forge edited it.
        if cmp -s "$b/$rel" "$o/$rel"; then
          rm -f "$o/$rel"
          printf 'removed: %s\n' "$rel_dir/$rel" >>"$REPORT"
        else
          printf 'kept: %s (removed upstream, edited by forge)\n' "$rel_dir/$rel" >>"$REPORT"
        fi
      fi
    done <"$TMP/files"
  fi
  printf '%s %s %s\n' "$name" "$folder" "$base" >>"$APPLY"
done <"$ENTRIES"

# Write back: each merged folder in place of the bundled one, and its base in the lock.
while read -r name folder base; do
  rm -rf "${ROOT:?}/$PLUGIN/$folder/$name"
  mkdir -p "$ROOT/$PLUGIN/$folder"
  cp -Rp "$TMP/out/$name" "$ROOT/$PLUGIN/$folder/$name"
  awk -v n="$name:" -v old="$base" -v new="$TAG@$SHA" '{
    split($0, f, " ")
    if (f[1] == n && f[3] == old) { i = index($0, " " old " "); if (i == 0) i = index($0, " " old); $0 = substr($0, 1, i) new substr($0, i + 1 + length(old)) }
    print
  }' "$LOCK" >"$TMP/lock"
  cat "$TMP/lock" >"$LOCK"
done <"$APPLY"

cat "$REPORT"
COUNT=$(wc -l <"$CONFLICTS" | tr -d ' ')
SKILLS=$(wc -l <"$APPLY" | tr -d ' ')
if [ "$COUNT" -gt 0 ]; then
  sed 's/^/conflict: /' "$CONFLICTS"
  printf '==> merged %s skills to %s (%s): %s files left with conflict markers; resolve them, review git diff, commit\n' "$SKILLS" "$TAG" "$SHA" "$COUNT"
  exit 1
fi
printf '==> merged %s skills to %s (%s), clean; review git diff and commit\n' "$SKILLS" "$TAG" "$SHA"
