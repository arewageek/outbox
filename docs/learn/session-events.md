# Session events

How devices learn that the host stopped or restarted.

## Source (read 2026-12-30)

The [HTML standard, server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html):

- An event with a name goes to `addEventListener(name)`, not `onmessage`.
- The browser reconnects when a stream ends, but not after `close()`, nor after
  an answer other than 200.

No package is involved.

## Design decisions

| Decision | Why |
|---|---|
| A random session ID, sent first | Item numbers restart at 1, so numbers alone cannot tell sessions apart |
| Clear the list when the ID changes | The old session's files no longer exist on the host |
| `key={session}` on the list | React would otherwise reuse an old bubble's state for a new item with the same number |
| `ended` closes the stream in the web app | The browser would otherwise keep reconnecting |
| `ended` is written whenever a stream is cancelled | If the device left instead, the write goes nowhere |

## The bug this fixed

An old tab was let back in by a new cookie, then skipped new items whose numbers
it had already seen. Reproduced: with two old messages and three new ones, it
showed only the third new one.

## Building on it

Rejoining without scanning (#9) needs the app to keep trying after `ended`.

## Unverified

Real phones, and what a phone shows if it was asleep when the host stopped.
