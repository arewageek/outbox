# Project Architecture (Local)

Rules that apply to Outbox only. Universal rules are in [global.md](global.md).

## INTERFACE
> The app shows only what someone needs to decide.

### Words
- **RULE**: Use plain words, and one name for one thing.
- **IMPLEMENTATION**: The computer running Outbox is the "host". What joins it is a "device".

### Header
- **RULE**: The header says where you are and whether you are connected. One-time choices go elsewhere.
- **IMPLEMENTATION**: See `RememberPrompt.tsx` and `DeviceMenu.tsx`.

## RELEASES
> How versions are named and built.

### Version
- **RULE**: The release tag is the only place with the version number.
- **CONTEXT**: The tag and the app cannot disagree.
- **IMPLEMENTATION**: `packaging/release-version.sh`.

### Build Tools
- **RULE**: Read the documentation for the tool version that GitHub's machines have.
- **CONTEXT**: Options change between versions.
- **IMPLEMENTATION**: Sources are listed in `docs/learn/releases.md`.
