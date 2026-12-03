#!/usr/bin/env bash
# A configured host on main with the upstream base of wayfinder in .claude/skills/wayfinder/, for the run that loads no plugin.
source "$(dirname "${BASH_SOURCE[0]}")/../../../lib/host.sh"
repo
tracker
config
base wayfinder
commit "forge config, the upstream base of wayfinder"
