#!/usr/bin/env bash
# Builds bin/Outbox-Setup.exe. Needs Windows with Git Bash and Inno Setup 6.
# Usage: build.sh VERSION
set -euo pipefail
cd "$(dirname "$0")/../.."

version=$1
mkdir -p bin
packaging/build-host.sh windows amd64 "$version" "$PWD/bin/outbox.exe"

"/c/Program Files (x86)/Inno Setup 6/ISCC.exe" "-dVersion=$version" packaging/windows/outbox.iss
