#!/usr/bin/env bash
# Builds bin/Outbox-Setup.exe. Needs Windows with Git Bash and Inno Setup 6.
# Usage: build.sh VERSION
set -euo pipefail
cd "$(dirname "$0")/../.."

version=$1
mkdir -p bin
(cd apps/host && CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath \
  -ldflags "-s -w -X main.version=$version" -o ../../bin/outbox.exe ./cmd/outbox)

"/c/Program Files (x86)/Inno Setup 6/ISCC.exe" "--define=Version=$version" packaging/windows/outbox.iss
