.PHONY: install dev build check format

VERSION ?= $(shell git describe --tags --always --dirty 2>/dev/null || echo dev)
PORT ?= 4321
# Where Vite listens during development. Only the host talks to it.
DEV_PORT ?= 5173

install:
	pnpm --dir apps/web install

# Runs Vite in the background and the host in front of it, so there is one link.
# The trap stops Vite when the host stops.
dev:
	@(cd apps/web && exec ./node_modules/.bin/vite --port $(DEV_PORT) --strictPort --logLevel warn) & \
	trap "kill $$! 2>/dev/null" EXIT; trap "exit 0" INT TERM; \
	cd apps/host && go run ./cmd/outbox --port $(PORT) --dev-server http://localhost:$(DEV_PORT)

build:
	pnpm --dir apps/web build
	cd apps/host && go build -ldflags "-X main.version=$(VERSION)" -o ../../bin/outbox ./cmd/outbox

check:
	pnpm --dir apps/web lint
	pnpm --dir apps/web typecheck
	cd apps/host && test -z "$$(gofmt -l .)" && go vet ./... && go test ./...

format:
	pnpm --dir apps/web format
	cd apps/host && gofmt -w .
