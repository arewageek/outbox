# Outbox

Share text and files between your devices over the same Wi-Fi.

Status: project skeleton. No sharing features yet. See [PRD.md](PRD.md).

## Layout

- `apps/host`: Go CLI that will serve the web app
- `apps/web`: React web app

## Development

Needs Go 1.27, Node 24 and pnpm.

    make install   # install web dependencies
    make dev-web   # run the web app with live reload
    make build     # build bin/outbox
    make check     # lint, typecheck, format check, vet and test
    make format    # format all code

See [CONTRIBUTING.md](CONTRIBUTING.md) before sending changes.
