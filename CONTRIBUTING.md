# Contributing

Outbox should be easy to read. Someone new to the code should be able to follow
it from its structure and names.

## Conventions

- Choose names that explain themselves.
- Keep files small, each with one job.
- Write comments that say why, not what.
- Add a dependency only with a clear reason, and say it in the pull request.
- Do not add an abstraction until it is needed twice.

## Before opening a pull request

    make format
    make build check

[PRD.md](PRD.md) describes what is in and out of scope.
