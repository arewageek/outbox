#!/usr/bin/env bash
# Installs bin/outbox.deb and starts Outbox. Meant for GitHub's machines.
# Usage: test.sh VERSION
set -euo pipefail
cd "$(dirname "$0")/../.."

version=$1

sudo apt-get install --yes ./bin/outbox.deb
outbox --version | grep --fixed-strings --line-regexp "outbox $version"
outbox --no-browser & # this machine has no screen
packaging/wait-for-outbox.sh
kill %1
sudo apt-get remove --yes outbox
