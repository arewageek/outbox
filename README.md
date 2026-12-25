# Outbox

Share text and files between your devices over the same Wi-Fi.

Status: early. Devices can join and share text. Files and images come next.
See [PRD.md](PRD.md).

## Run

    make install build
    ./bin/outbox

Scan the QR code with a device on the same Wi-Fi. Press Ctrl+C to end the
session, which clears everything shared.

- `--host` sets the address in the QR code, if the detected one is wrong (for
  example with a VPN).
- `--port` changes the port (default 4321). Your firewall must allow it.

Traffic is not encrypted, so use Outbox only on networks you trust.

## Layout

- `apps/host`: Go CLI that serves the web app and relays the feed
- `apps/web`: React web app

## Development

Needs Go 1.27, Node 24 and pnpm.

    make install   # install web dependencies
    make dev-web   # web app with live reload (also run bin/outbox)
    make build     # build bin/outbox
    make check     # lint, typecheck, format check, vet and test
    make format    # format all code

With `make dev-web`, join by opening the "On this computer" link with its port
changed to the one Vite prints.

See [CONTRIBUTING.md](CONTRIBUTING.md) before sending changes.
