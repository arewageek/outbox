# Remembered devices

A device that taps "Remember" joins later sessions without scanning.

## Sources (read 2026-12-30)

- MDN [Set-Cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie):
  a cookie without `Max-Age` or `Expires` is removed when the browser closes.
- [HTML standard, server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html):
  a browser may keep reconnecting after a network error, and stops when refused.
- MDN [popover](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/popover):
  closes on Esc or a tap outside, in browsers since April 2024.
- `go doc os.UserConfigDir`.

No new package was added.

## Design decisions

| Decision | Why |
|---|---|
| Only after a tap | A guest who scans once should not see later sessions |
| Each device has its own key | An old photo of a QR code stays useless |
| Only a hash is saved | Reading the file does not let anyone in. The keys are long and random, so a plain SHA-256 is enough |
| 30 days since the last use | Devices I stop using lose access by themselves |
| The file is read for every check | `outbox forget` reaches a running host without the two having to talk |
| The device cookie lasts as long | My own messages stay on the right after the browser was closed |
| Asked in a card, once per session | It is a one-time choice, so it does not belong in the header |
| Forgetting keeps the device in until the host stops | Being thrown out halfway through sending something would be a surprise |
| The host prints why devices are not recognized | A damaged file would otherwise look as if every device had been forgotten |

## Limits

- Traffic is not encrypted. Someone spying on the network, or pretending to be
  the host by claiming its name, can copy a key and use it until the device is
  forgotten.
- Cookies belong to one address. A device remembered at the name is not
  remembered at the number, or the other way round.
- `outbox forget` does not close pages that are open. Restart the host for that.

## Building on it

Forgetting another device, such as a lost phone, needs names so that I can tell
them apart. Until then, `outbox forget` is the way.

## Tested

Go tests, and headless Chromium on Linux: an open page rejoining after a
restart, a new page opening from its address, a guest staying out, forgetting,
and the cookies' lifetime.

## Unverified

- Real phones: opening from a bookmark or home screen icon the next day, and
  whether a page left open in the background rejoins by itself.
- Safari and Firefox. Browsers may give up reconnecting; reloading then helps.
