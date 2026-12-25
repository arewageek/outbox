.PHONY: install dev-web build check format

VERSION ?= $(shell git describe --tags --always --dirty 2>/dev/null || echo dev)

install:
	pnpm --dir apps/web install

dev-web:
	pnpm --dir apps/web dev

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
