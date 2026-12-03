#!/bin/sh
# refresh-matt-skills.sh <tag>: merge a release of the upstream skills repository into the bundled
# skills, three-way per file from each skill's base in plugins/forge-sdlc/UPSTREAM.lock.
#
# Clean hunks are applied, overlapping ones are left as conflict markers in the file, and each
# merged skill's base in the lock is rewritten to <tag>@<sha>. Nothing is staged or committed: review
# `git diff` and commit by hand. The upstream text is read from a clone (the lock's `repo:`,
# fetched into a temp dir) or, offline, from the local clone named by MATT_SKILLS_SRC; no second
# copy of upstream is kept in the repository.
#
# Exit 0 a clean merge, 1 a merge that left conflicts, 2 bad usage, an unknown tag, a dirty
# bundle, or any other refusal (nothing is written then), 3 a failed write-back (part of the
# bundle written: `git checkout` it before a rerun).
set -eu

PROG=refresh-matt-skills.sh
# die <message> [<status>]: the message on stderr, exit <status> (2 by default).
die() {
  printf '%s: %s\n' "$PROG" "$1" >&2
  exit "${2:-2}"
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

# A release tag only: a sha, a branch or a revision like <tag>~1 is no pin, so the tag must be a ref
# of its own, matched whole.
git -C "$SRC" check-ref-format "refs/tags/$TAG" && git -C "$SRC" show-ref --verify --quiet "refs/tags/$TAG" ||
  die "not a release tag of the source: $TAG"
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
NAMES=$TMP/names        # the entries' names seen so far
: >"$REPORT"
: >"$NAMES"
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
  git -C "$SRC" archive --format=tar -o "$TMP/archive.tar" "$1:$2" || die "git archive failed on $1:$2"
  tar -x -f "$TMP/archive.tar" -C "$3" || die "could not extract $1:$2"
}

# Stage and merge every skill in $TMP before anything in the repository is written, so a refusal
# leaves the bundle and the lock as they were.
while IFS= read -r line; do
  # shellcheck disable=SC2086 # split the line into its fields
  set -- $line
  [ "$#" -ge 4 ] || die "UPSTREAM.lock: an entry needs a kind, a base and a path: $1"
  # The name ends in a colon: the base rewrite finds the entry's line by it.
  case $1 in
    *:) ;;
    *) die "UPSTREAM.lock: an entry starts with its name and a colon, not '$1'" ;;
  esac
  name=${1%:}
  # The name becomes a folder under the bundle: one plain folder name, never a path out of it.
  case $name in
    '' | . | .. | */*) die "UPSTREAM.lock: an entry's name is one folder name, not '$name'" ;;
  esac
  # One entry per name: the name keys its temp dirs, its folder and its line in the lock.
  ! grep -Fxq -- "$name" "$NAMES" || die "UPSTREAM.lock lists $name twice"
  printf '%s\n' "$name" >>"$NAMES"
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

  base_dir=$TMP/base/$name
  target_dir=$TMP/target/$name
  out_dir=$TMP/out/$name
  rel_dir=$PLUGIN/$folder/$name
  archive "$base_sha" "$where" "$base_dir" || die "$name: $where is not in its base $base"
  archive "$SHA" "$where" "$target_dir" || die "$name: $where is not in $TAG"
  mkdir -p "$out_dir"

  if [ ! -d "$ROOT/$rel_dir" ]; then
    # A skill new to the bundle: the release's folder as it is.
    cp -Rp "$target_dir/." "$out_dir/"
    printf 'added: %s\n' "$rel_dir" >>"$REPORT"
  else
    cp -Rp "$ROOT/$rel_dir/." "$out_dir/"
    { files_in "$base_dir"; files_in "$target_dir"; files_in "$out_dir"; } | sort -u >"$TMP/files"
    while IFS= read -r rel; do
      if [ -f "$target_dir/$rel" ]; then
        if [ -f "$out_dir/$rel" ]; then
          from=$base_dir/$rel
          [ -f "$from" ] || from=$EMPTY
          rc=0
          git merge-file -q -L forge -L "$base_tag" -L "$TAG" "$out_dir/$rel" "$from" "$target_dir/$rel" || rc=$?
          if [ "$rc" -ge 128 ]; then die "git merge-file failed on $rel_dir/$rel"; fi
          if [ "$rc" -gt 0 ]; then printf '%s\n' "$rel_dir/$rel" >>"$CONFLICTS"; fi
        elif [ -f "$base_dir/$rel" ]; then
          # Removed by forge: it stays removed; say so when upstream changed it.
          cmp -s "$base_dir/$rel" "$target_dir/$rel" ||
            printf 'skipped: %s (removed by forge, changed upstream)\n' "$rel_dir/$rel" >>"$REPORT"
        else
          mkdir -p "$(dirname "$out_dir/$rel")"
          cp -p "$target_dir/$rel" "$out_dir/$rel"
          printf 'added: %s\n' "$rel_dir/$rel" >>"$REPORT"
        fi
      elif [ -f "$base_dir/$rel" ] && [ -f "$out_dir/$rel" ]; then
        # Removed upstream: gone when forge left it as it was, kept when forge edited it.
        if cmp -s "$base_dir/$rel" "$out_dir/$rel"; then
          rm -f "$out_dir/$rel"
          printf 'removed: %s\n' "$rel_dir/$rel" >>"$REPORT"
        else
          printf 'kept: %s (removed upstream, edited by forge)\n' "$rel_dir/$rel" >>"$REPORT"
        fi
      fi
    done <"$TMP/files"
  fi
  printf '%s %s %s\n' "$name" "$folder" "$base" >>"$APPLY"
done <"$ENTRIES"

# The new lock, built in $TMP before anything is written: each merged entry's third field swapped
# for the new base (spaces or tabs between fields), on exactly one line of the lock.
cp "$LOCK" "$TMP/lock" || die "could not copy UPSTREAM.lock"
while read -r name folder base; do
  awk -v n="$name:" -v old="$base" -v new="$TAG@$SHA" '
    {
      split($0, f, " ")
      if (f[1] == n && f[3] == old && match($0, /^[ \t]*[^ \t]+[ \t]+[^ \t]+[ \t]+/)) {
        $0 = substr($0, 1, RLENGTH) new substr($0, RLENGTH + 1 + length(old))
        changed++
      }
      print
    }
    END { exit changed == 1 ? 0 : 3 }
  ' "$TMP/lock" >"$TMP/lock.next" ||
    die "UPSTREAM.lock: $name: its entry's line is not found exactly once to move its base"
  mv "$TMP/lock.next" "$TMP/lock" || die "could not stage UPSTREAM.lock"
done <"$APPLY"

# Write back: each merged folder in place of the bundled one, then the lock. A failure here has
# written part of the bundle: exit 3, and `git checkout` the bundle before a rerun.
while read -r name folder base; do
  rm -rf "${ROOT:?}/$PLUGIN/$folder/$name" || die "could not remove $PLUGIN/$folder/$name" 3
  mkdir -p "$ROOT/$PLUGIN/$folder" || die "could not create $PLUGIN/$folder" 3
  cp -Rp "$TMP/out/$name" "$ROOT/$PLUGIN/$folder/$name" || die "could not write $PLUGIN/$folder/$name" 3
done <"$APPLY"
cat "$TMP/lock" >"$LOCK" || die "could not write $PLUGIN/UPSTREAM.lock" 3

cat "$REPORT"
CONFLICTED=$(wc -l <"$CONFLICTS" | tr -d ' ')
SKILLS=$(wc -l <"$APPLY" | tr -d ' ')
if [ "$CONFLICTED" -gt 0 ]; then
  sed 's/^/conflict: /' "$CONFLICTS"
  printf '==> merged %s skills to %s (%s): %s files left with conflict markers; resolve them, review git diff, commit\n' "$SKILLS" "$TAG" "$SHA" "$CONFLICTED"
  exit 1
fi
printf '==> merged %s skills to %s (%s), clean; review git diff and commit\n' "$SKILLS" "$TAG" "$SHA"
