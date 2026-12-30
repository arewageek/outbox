#!/usr/bin/env bash
# Installs bin/Outbox-Setup.exe, opens Outbox from the Start menu and uninstalls
# it. Meant for GitHub's machines.
set -euo pipefail
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1 # keeps Git Bash from turning /VERYSILENT into a path

bin/Outbox-Setup.exe /VERYSILENT /SUPPRESSMSGBOXES
installed="$(cygpath "$LOCALAPPDATA")/Programs/Outbox"
"$installed/outbox.exe" --version

cmd.exe /c start "" "$APPDATA\\Microsoft\\Windows\\Start Menu\\Programs\\Outbox.lnk"
packaging/wait-for-outbox.sh

taskkill.exe /F /IM outbox.exe
"$installed/unins000.exe" /VERYSILENT /SUPPRESSMSGBOXES
