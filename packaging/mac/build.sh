#!/usr/bin/env bash
# Builds bin/Outbox.dmg. Needs a Mac. Usage: build.sh VERSION
set -euo pipefail
cd "$(dirname "$0")/../.."

version=$1
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT

disk=$root/disk
contents=$disk/Outbox.app/Contents
mkdir -p bin "$contents/MacOS" "$contents/Resources"

for arch in amd64 arm64; do
  (cd apps/host && CGO_ENABLED=0 GOOS=darwin GOARCH=$arch go build -trimpath \
    -ldflags "-s -w -X main.version=$version" -o "$root/outbox-$arch" ./cmd/outbox)
done
# One program that runs on both Intel and Apple chips.
lipo -create "$root/outbox-amd64" "$root/outbox-arm64" -output "$contents/MacOS/outbox"

install -m755 packaging/mac/open-in-terminal "$contents/MacOS/"
install -m755 packaging/mac/Outbox.command "$contents/Resources/"
install -m644 packaging/icon/outbox.icns "$contents/Resources/"
sed "s/@VERSION@/$version/" packaging/mac/Info.plist >"$contents/Info.plist"

# "-" signs without an Apple account. Apple chips refuse unsigned programs.
codesign --force --sign - "$contents/MacOS/outbox"
codesign --force --sign - "$disk/Outbox.app"

ln -s /Applications "$disk/Applications" # where to drag the app
hdiutil create -volname Outbox -srcfolder "$disk" -format UDZO -ov bin/Outbox.dmg
