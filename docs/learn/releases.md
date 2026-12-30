# Releases

How a version tag becomes installers for Windows, Mac and Ubuntu.

## Sources (read 2026-12-30)

- Windows: [Inno Setup help](https://jrsoftware.org/ishelp/):
  [PrivilegesRequired](https://jrsoftware.org/ishelp/topic_setup_privilegesrequired.htm),
  [silent install](https://jrsoftware.org/ishelp/topic_setupcmdline.htm),
  [compiler options](https://jrsoftware.org/ishelp/topic_isppcc.htm).
- Mac: [Safely open apps on your Mac](https://support.apple.com/en-us/102445).
- Ubuntu: [dpkg-deb](https://manpages.ubuntu.com/manpages/noble/en/man1/dpkg-deb.1.html),
  [desktop entry keys](https://specifications.freedesktop.org/desktop-entry-spec/latest/recognized-keys.html).
- GitHub: [gh release create](https://cli.github.com/manual/gh_release_create),
  [what is on the Windows machine](https://github.com/actions/runner-images/blob/main/images/windows/Windows2025-Readme.md)
  (Inno Setup is).
- `go doc os/signal`, section Windows.

## Making a release

1. Push a tag from `main`: `git tag v0.1.0`, then `git push origin v0.1.0`.
2. `release.yml` builds each installer on its own system, installs it, opens
   Outbox and checks that it answers. Any failure stops the release.
3. It makes a **draft** release. I publish it after the checks at the end of this
   note.

Pull requests that touch the host or `packaging/` run step 2 as well. Their
installers can be downloaded from the workflow run.

## Design decisions

| Decision | Why |
|---|---|
| Installers, not archives | People expect to install a program and find it among their apps |
| Each system builds its own | The Mac and Windows tools only run there, and so do the tests |
| Opens in a terminal window | Outbox is a terminal program. A window of its own is a separate job |
| `--keep-open` | An app's terminal window closes with the program, which would hide the error |
| Windows installs for one user | No admin password |
| One Mac file for both chips | Nobody has to know which chip they have |
| Same file names in every release | Links to the latest version keep working |
| The tag is the only place with the version number | It cannot disagree with the app. Builds without a tag say `dev` |
| Draft first | I can try the files before anyone else gets them |

The `.ico` and `.icns` files were made from `packaging/icon/outbox.svg`. Make
them again if the logo changes.

## What differs from the docs

The Inno Setup help describes long options such as `--define`. Version 6.7.1, on
GitHub's Windows machine, answers "Unknown option". `build.sh` uses `-d` instead.

## Limits

- Nothing is signed with a paid certificate, so Mac and Windows warn on first
  open. The Mac app has a signature without an identity, because Apple chips
  refuse programs with none.
- Windows and Ubuntu installers are for Intel and AMD only.
- There are no automatic updates.

## Before publishing a draft

The workflow installs and starts Outbox on each system. These need a person:

- **Mac:** download the file with a browser, allow it with "Open Anyway", and
  check that the terminal window opens without a second warning.
- **Windows:** download it with a browser, and go through the warning and the
  firewall question.
- **Ubuntu:** open Outbox from the apps list.
- **All:** join from a phone and share a file each way.
