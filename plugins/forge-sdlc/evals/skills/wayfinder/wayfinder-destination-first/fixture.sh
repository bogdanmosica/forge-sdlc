#!/usr/bin/env bash
# A configured host on main; the plugin arm reads the bundled wayfinder by file through skill-path.
source "$(dirname "${BASH_SOURCE[0]}")/../../../lib/host.sh"
repo
tracker
config
commit "forge config"
