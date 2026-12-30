# A name on the local network

The join link uses a name such as `outbox-laptop.local`, so bookmarks keep
working when the computer's address or Wi-Fi changes.

## Sources (read 2026-12-30)

- [RFC 6762, Multicast DNS](https://www.rfc-editor.org/rfc/rfc6762.html):
  checking a name before use (8.1), answers to simple clients (6.7).
- [Android DNS resolver](https://source.android.com/docs/core/ota/modular-system/dns-resolver):
  `.local` names work since November 2021, using simple one-shot queries.
- [Apple Bonjour](https://developer.apple.com/bonjour/).
- [pion/mdns v2](https://pkg.go.dev/github.com/pion/mdns/v2), version 2.2.2, docs
  and source. MIT licensed.
- `go doc net.ListenMulticastUDP`.

## Packages

- `github.com/pion/mdns/v2`: answers name lookups. Writing the protocol ourselves
  would be easy to get subtly wrong.
- `golang.org/x/net/ipv4`: the package takes its socket in this form. It was
  already needed by the package itself.

## Design decisions

| Decision | Why |
|---|---|
| The computer's name is part of the default | Two people running Outbox would otherwise clash |
| No numbering on a clash (`outbox-2`) | The name would depend on who started first, so a bookmark could open another computer |
| Fall back to the address on a clash | Outbox still works, and says how to pick another name |
| Answers last 10 seconds | The RFC's limit for simple clients such as Android, and a changed address is noticed quickly |
| IPv4 only | The backup link is IPv4 too, and home networks have it |

## What the package leaves to us

- It reads the computer's addresses once, at start. `followNetwork` restarts it
  when they change.
- It does not check whether a name is taken. `checkNameIsFree` does.

## Tested on Linux

- An Android phone opened a `.local` name on my Wi-Fi. That name was
  announced by Avahi, not by Outbox.
- Outbox answers the kind of query Android sends, alongside Avahi and Spotify.
- Two hosts on one computer, a name taken by another address (simulated), a
  changed address (simulated in a copy of the code), and stopping.

## Unverified

- A phone opening the name announced by Outbox itself.
- Really moving from one Wi-Fi to another.
- iPhones, and Mac or Windows as the host. It builds for both, but was not run.
