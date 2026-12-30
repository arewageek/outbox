# Releases

How a version tag becomes installers for Windows, Mac and Ubuntu.

## Sources (read 2026-12-30)

- Windows: [Inno Setup help](https://jrsoftware.org/ishelp/):
  [PrivilegesRequired](https://jrsoftware.org/ishelp/topic_setup_privilegesrequired.htm),
  [silent install](https://jrsoftware.org/ishelp/topic_setupcmdline.htm),
  [compiler options](https://jrsoftware.org/ishelp/topic_isppcc.htm).
  Pages describe version 7. GitHub's machine has 6.7.1, so I checked its
  options in the [6.7.1 source](https://github.com/jrsoftware/issrc/blob/is-6_7_1/Projects/ISCC.dpr).
- Windows warning: [SmartScreen reputation](https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/smartscreen-reputation).
- Mac: [Safely open apps on your Mac](https://support.apple.com/en-us/102445), and
  [signing on Apple chips](https://developer.apple.com/documentation/macos-release-notes/macos-big-sur-11_0_1-universal-apps-release-notes):
  every program needs a signature, and one without an identity is enough.
- Ubuntu: [dpkg-deb](https://manpages.ubuntu.com/manpages/noble/en/man1/dpkg-deb.1.html),
  [desktop entry keys](https://specifications.freedesktop.org/desktop-entry-spec/latest/recognized-keys.html).
- GitHub: [job outputs](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/pass-job-outputs),
  [checkout](https://github.com/actions/checkout),
  [gh release create](https://cli.github.com/manual/gh_release_create),
  [what is on the Windows machine](https://github.com/actions/runner-images/blob/main/images/windows/Windows2025-Readme.md)
  (Inno Setup is).
- `go doc os/signal`, section Windows.

## Making a release

1. Push a tag from `main`: `git tag v0.1.0`, then `git push origin v0.1.0`.
2. `release.yml` refuses a tag that is not like `v0.1.0` or is not on `main`.
3. It builds each installer on its own system, installs it, checks the version,
   opens Outbox and checks that it answers. Any failure stops the release.
4. It makes a **draft** release. I publish it after the checks at the end of this
   note.

Pull requests that touch the host or `packaging/` run step 3 as well. Their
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

## Inno Setup versions

Long options such as `--define` came with version 7. Version 6.7.1 knows only
the short ones, so `build.sh` uses `-d`, which works in both.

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
