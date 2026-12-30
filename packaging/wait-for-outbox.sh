#!/usr/bin/env bash
# Succeeds once Outbox serves its web app on this computer.
set -euo pipefail

for _ in {1..30}; do
  if curl --silent --max-time 2 http://localhost:4321/ | grep --quiet '<title>Outbox</title>'; then
    echo "Outbox is running."
    exit 0
  fi
  sleep 1
done
echo "Outbox did not start." >&2
exit 1
