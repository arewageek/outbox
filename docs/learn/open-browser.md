# Opening the browser

When Outbox starts, it opens the feed in the default browser, already joined.
Until something is shared, every device shows the QR code on that page.

## Sources (read 2026-12-31)

- Ubuntu: `man xdg-open`. It opens a link in the preferred browser, inside a
  desktop session only.
- Mac: the `open` command. Its manual (`man open`) is on every Mac.
- Windows: [ShellExecuteW](https://learn.microsoft.com/en-us/windows/win32/api/shellapi/nf-shellapi-shellexecutew).
  It asks for COM to be initialized first. The page speaks of files and folders,
  not of web links.
- Snap [home interface](https://snapcraft.io/docs/reference/interfaces/home-interface/):
  snaps can read only non-hidden files in the home folder.
- `go doc net/http.CrossOriginProtection`: compares `Sec-Fetch-Site`, or `Origin`
  with `Host`. `GET` is always allowed.
- `go doc golang.org/x/sys/windows.ShellExecute`, and `go doc syscall.SysProcAttr`.

`golang.org/x/sys` was already part of Outbox through another package.

## Design decisions

| Decision | Why |
|---|---|
| Opens the `localhost` link | It works without any network name |
| The browser starts in its own session (`Setsid`) | `xdg-open` can start the browser from the terminal, and Ctrl+C would close both |
| The link works once | Other accounts can see it for as long as the browser runs, so it must not hold the session key |
| Not a private file that leads to the page | Ubuntu installs Firefox as a snap, which cannot read hidden folders |
| Posts from other sites are refused with Go's `CrossOriginProtection` | Any page at `localhost` could otherwise post as this device |
| Outbox does not wait for it | `xdg-open` may not return until the browser is closed |
| A failure prints the link and nothing stops | Other devices can still join |
| `--no-browser` | For computers without a screen |
| The QR code is on the empty page | A new user sees what to do next without looking for it |
| Every device shows it | One rule for all is simpler, and any joined device can add the next one |

## Limits

- Each start opens a new tab, even if an old one is still open.
- Other accounts on the same computer can see the link in the list of running
  programs. One that opens it before my browser does would join in its place, and
  my browser would say that the link has expired.
- Browsers share cookies between all ports of `localhost`, so another program
  serving a page there receives the session key. Outbox refuses posts from other
  pages, but it cannot stop a harmful program already running on the computer.

## Before a release

See the browser open on Windows and on a Mac. The workflow only checks that
Outbox starts.
