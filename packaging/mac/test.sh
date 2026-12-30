#!/usr/bin/env bash
# Installs bin/Outbox.dmg and opens Outbox. Meant for GitHub's machines.
set -euo pipefail
cd "$(dirname "$0")/../.."

hdiutil attach bin/Outbox.dmg -mountpoint /tmp/outbox-disk
cp -R /tmp/outbox-disk/Outbox.app /Applications/
hdiutil detach /tmp/outbox-disk

codesign --verify --strict --verbose /Applications/Outbox.app
lipo -info /Applications/Outbox.app/Contents/MacOS/outbox
/Applications/Outbox.app/Contents/MacOS/outbox --version
open /Applications/Outbox.app
packaging/wait-for-outbox.sh
