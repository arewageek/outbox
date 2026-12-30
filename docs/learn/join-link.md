# Join link in the web app

Tapping "Connected" on any joined device shows the QR code and a "Copy link"
button, so nobody has to go back to the terminal to add a device.

## Sources (read 2026-12-31)

- `go doc rsc.io/qr`, and its source: the PNG already has the white border that
  scanners need.
- MDN [toggle event](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/toggle_event):
  says when a popover opens or closes.
- MDN [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using).

`rsc.io/qr` draws the image. It was already part of Outbox, because the package
that prints the QR code in the terminal uses it.

## Design decisions

| Decision | Why |
|---|---|
| The host makes the link | The page may be open at `localhost`, which no other device can use |
| The host draws the QR code | The web app needs no package for it |
| Any joined device can show it | Whoever joined can already pass the link on |
| Loaded when the menu opens, and removed when it closes | The link lets people in, so it is on the page only while needed |
| `Cache-Control: no-store` | The browser should not keep the link either |
| A popover, not a modal dialog | Over plain HTTP, copying selects a hidden field outside the menu, and a modal dialog blocks everything outside it |

## Limits

- The QR code has the computer's name, not the backup link with numbers. If a
  device cannot open the name, use the backup link in the terminal.
- A device that joined can invite others until the host stops.

## Building on it

Hiding the terminal needs this first, since the terminal was the only place with
the QR code.
