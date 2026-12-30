#!/usr/bin/env bash
# Builds the program that every installer contains. The web app must be built
# first. Usage: build-host.sh SYSTEM CHIP VERSION OUTPUT
set -euo pipefail
cd "$(dirname "$0")/.."

CGO_ENABLED=0 GOOS=$1 GOARCH=$2 go build -C apps/host -trimpath \
  -ldflags "-s -w -X main.version=$3" -o "$4" ./cmd/outbox
