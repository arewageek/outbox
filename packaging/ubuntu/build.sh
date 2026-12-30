#!/usr/bin/env bash
# Builds bin/outbox.deb. Usage: build.sh VERSION
set -euo pipefail
cd "$(dirname "$0")/../.."
umask 022 # only the owner may change the installed files

version=$1
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
chmod 755 "$root" # mktemp makes it private, and the package would keep that

mkdir -p bin "$root/usr/bin"
(cd apps/host && CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath \
  -ldflags "-s -w -X main.version=$version" -o "$root/usr/bin/outbox" ./cmd/outbox)

install -Dm644 packaging/ubuntu/outbox.desktop "$root/usr/share/applications/outbox.desktop"
install -Dm644 packaging/icon/outbox.svg "$root/usr/share/icons/hicolor/scalable/apps/outbox.svg"
install -Dm644 LICENSE "$root/usr/share/doc/outbox/copyright"
install -Dm644 packaging/ubuntu/control "$root/DEBIAN/control"
sed -i "s/@VERSION@/$version/" "$root/DEBIAN/control"

dpkg-deb --root-owner-group --build "$root" bin/outbox.deb
