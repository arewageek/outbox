# AI Developer Memory & Context (Global)

This document captures universal architectural rules and paradigms. Information is grouped into discrete topics to ensure efficient lookup.

## MEMORY ORGANIZATION
> Rules for how this system should be maintained.

### Tiers & Capture
- **GLOBAL vs PROJECT**: Universal rules go here. Project-specific rules go to `project.md`.
- **AUTO-CAPTURE**: Always document "Always/Never/Must" rules immediately into the correct topic section.
- **CLEANLINESS**: Keep all system context in the `.brain/` directory.

## CODE QUALITY
> Outbox is open source. A newcomer should follow the code from its structure and names.

### Readability
- **RULE**: Choose names that explain themselves. Keep files small, each with one job.
- **CONTEXT**: The code is read by users and contributors.
- **IMPLEMENTATION**: See the layout in `apps/host/internal/` and `apps/web/src/`.

### Comments
- **RULE**: Write comments that say why, not what.
- **CONTEXT**: The code already shows what it does.

### Simplicity
- **RULE**: Do not add an abstraction until it is needed twice.
- **CONTEXT**: Plain code is easier to change.

## DEPENDENCIES
> Keep the program small.

### Adding Packages
- **RULE**: Add a dependency only with a clear reason, and state it in the pull request.
- **CONTEXT**: Each dependency is something to trust and maintain.

## CHECKS
> What must pass before a change is shared.

### Before a Pull Request
- **RULE**: Format, build and check the code.
- **IMPLEMENTATION**: `make format`, then `make build check`.
