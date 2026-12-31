# Outbox

Share text and files between your devices over the same Wi-Fi.

Status: early. Devices can join and share text, photos, videos and any other file.
See [PRD.md](PRD.md).

## Install

Download the file for your computer from the
[latest release](https://github.com/arewageek/outbox/releases/latest):

| Computer | File | How to install |
| --- | --- | --- |
| Windows (Intel or AMD) | `Outbox-Setup.exe` | Open it and follow the steps. |
| Mac | `Outbox.dmg` | Open it and drag Outbox to Applications. |
| Ubuntu (Intel or AMD) | `outbox.deb` | Run `sudo apt install ./outbox.deb` in the download folder. |

Other devices need only a browser.

I do not pay for signing certificates, so Windows and Mac warn you the first
time. Continue only if you downloaded the file from the link above.

- **Mac:** try to open Outbox, then go to System Settings > Privacy & Security,
  scroll down and click Open Anyway.
- **Windows:** if it says "Windows protected your PC", click More info, then Run
  anyway.

If your firewall asks, allow Outbox on private networks. Other devices cannot
join otherwise.

## Use

Open Outbox from your apps. Your browser opens and shows a QR code. Scan it with
a device on the same Wi-Fi.

A terminal window opens too. Press Ctrl+C there or close it to end the session,
which clears everything shared.

To add another device, scan the QR code on any device that already joined. Once
something is shared, tap "Connected" to see it.

To send files, tap the paperclip, or paste or drop them into the page. Any type
and size works, as long as this computer has room. While Outbox runs they are
kept in your user cache folder, under `outbox/<port>`, and deleted when it stops.

To skip scanning next time, tap "Remember" when asked and bookmark the page. A
device is forgotten after 30 days without use. To forget one sooner, tap
"Connected" on it. To forget every device, run this in a terminal:

| Computer | Command |
| --- | --- |
| Windows (Command Prompt) | `"%LOCALAPPDATA%\Programs\Outbox\outbox.exe" forget` |
| Mac | `/Applications/Outbox.app/Contents/MacOS/outbox forget` |
| Ubuntu | `outbox forget` |

The link uses your computer's name, such as `http://outbox-laptop.local:4321`, so
it stays the same when your Wi-Fi or address changes. If a device cannot open it,
use the link with numbers printed below it.

To start Outbox with one of these options, run the same command with the option
in place of `forget`:

- `--name` picks another name: `--name kitchen` gives `kitchen.local`.
- `--host` puts an address of your choice in the QR code instead of the name.
  Use it if the name does not work and the detected address is wrong (for
  example with a VPN).
- `--no-browser` does not open the browser.
- `--port` changes the port (default 4321). Your firewall must allow it.

Traffic is not encrypted, so use Outbox only on networks you trust. This matters
most for remembered devices: someone spying on the network could copy a device's
key and use it until the device is forgotten.

## Layout

- `apps/host`: Go CLI that serves the web app and relays the feed
- `apps/web`: React web app
  - `src/feed`: what devices see
  - `src/composer`: how they send
- `packaging`: installers for Windows, Mac and Ubuntu

## Development

Needs Go 1.27, Node 24 and pnpm. To build and run Outbox:

    make install build
    ./bin/outbox

### Commands

`make` runs the project's shortcuts. You only need it to work on Outbox.

| Command        | What it does                                                 |
| -------------- | ------------------------------------------------------------ |
| `make install` | Downloads the web app's packages. Run it once after cloning. |
| `make build`   | Builds everything into one program, `bin/outbox`.            |
| `make check`   | Checks code style and types, and runs the Go tests.          |
| `make format`  | Tidies the code style.                                       |
| `make dev`     | Runs Outbox in development mode.                             |

### Working on the web app

    make dev

This prints the usual QR code and link. Open the link: changes to the web app
appear as soon as you save. Press Ctrl+C to stop.

- `make dev PORT=5000` uses another port.
- Vite allows one dev server per project, so stop any other one first.
- After changing Go code, stop and run `make dev` again.
- Development mode serves the web app's source to your network, so use it only
  on a network you trust.

See [CONTRIBUTING.md](CONTRIBUTING.md) before sending changes.
