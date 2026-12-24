.PHONY: install dev-web build check

install:
	pnpm --dir apps/web install

dev-web:
	pnpm --dir apps/web dev

build:
	pnpm --dir apps/web build
	cd apps/host && go build -o ../../bin/outbox ./cmd/outbox

check:
	pnpm --dir apps/web typecheck
	cd apps/host && test -z "$$(gofmt -l .)" && go vet ./... && go test ./...
