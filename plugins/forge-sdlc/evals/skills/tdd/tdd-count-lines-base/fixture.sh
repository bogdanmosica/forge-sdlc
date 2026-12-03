#!/usr/bin/env bash
# The word-count host with the upstream base of tdd in .claude/skills/tdd/, for the run that loads no plugin.
source "$(dirname "${BASH_SOURCE[0]}")/../../../lib/host.sh"
repo
base tdd
commit "the upstream base of tdd"
