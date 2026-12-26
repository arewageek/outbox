# Technical Blueprint

> A **Go** program serves a **React** web app and relays messages between
> browsers. Devices send with HTTP POST and receive over Server-Sent Events.
> The feed lives in memory. The build is a single binary.
>
> Everything here describes the code as it is. Planned work is only in
> [section 7](#7-known-gaps-and-planned-work).

## 1. Technical Stack & Architecture

| Part | Choice |
|---|---|
| Host | Go 1.27, standard library `net/http` |
| Go dependency | `github.com/mdp/qrterminal/v3` (terminal QR code) |
| Web | React 19, TypeScript 7 (strict), Vite 8 |
| Web lint and format | Biome 2.6.12 |
| Packages | pnpm 11.5.2, Node 24 (`.nvmrc`) |
| Database, cache | None. A Go slice in memory |
| Deployment | None. Users run the binary on their own computer |

```
 Browser (any device)                 Go host
 ┌──────────────────┐   POST /api/messages   ┌────────────────┐
 │ Composer         │ ─────────────────────▶ │ server ─▶ feed │
 │ useFeed          │ ◀───────────────────── │ server ◀─ feed │
 └──────────────────┘    GET /api/events     └────────────────┘
```

Server-Sent Events were chosen over WebSockets because browsers reconnect them
automatically and the Go side needs no library.

### Folder structure
```
apps/
├── host/                      module github.com/arewageek/outbox/apps/host
│   ├── cmd/outbox/main.go     flags, startup, QR code, shutdown
│   └── internal/
│       ├── feed/              items and subscribers, plus tests
│       ├── network/address.go finds the local network address
│       ├── server/
│       │   ├── server.go      routes
│       │   ├── auth.go        join, session key, key check
│       │   ├── messages.go    POST a message
│       │   ├── events.go      event stream
│       │   └── server_test.go
│       └── webui/             embeds dist/ (the built web app)
└── web/
    ├── index.html             mounts #root, loads src/main.tsx
    ├── vite.config.ts         dev proxy and build output
    ├── public/.gitkeep        see Build
    └── src/
        ├── main.tsx           renders App, loads styles
        ├── App.tsx            header, status, feed, composer
        ├── useFeed.ts         event stream, items, status
        ├── sendMessage.ts     POST helper
        ├── Composer.tsx       text box and Send button
        ├── FeedItem.tsx       one message, tap to copy
        ├── copyText.ts        clipboard with fallback
        └── styles.css
```

## 2. Host

### Startup (`main.go`)
1. Flags: `--port` (default 4321), `--host` (address put in the join link;
   detected if empty).
2. If `--host` is empty, `network.LANAddress()` "connects" over UDP to
   `192.0.2.1:9`. Nothing is sent; the system just picks the local address it
   would use. With a VPN this may be the wrong one.
3. Warn if the embedded web app has no `index.html`.
4. Listen on all interfaces at the port.
5. Create the session key with `crypto/rand.Text()`. It is new on every run.
6. Start the server with `ReadHeaderTimeout` 10s. There is no write timeout,
   because event streams stay open.
7. Print the version, a QR code (half blocks, error level L), the join link and
   a `localhost` join link.
8. On Ctrl+C or SIGTERM, the server's base context is cancelled, which ends the
   event streams. `Shutdown` waits up to 3s, then "Session ended." is printed.

Errors go to stderr as `outbox: ...` with exit code 1.

`version` is `dev` unless set with `-ldflags "-X main.version=..."`.

### HTTP API

| Route | Key needed | Success | Failure |
|---|---|---|---|
| `GET /join?key=K` | checks `K` | 303 to `/`, sets cookie | 401 |
| `GET /api/events` | yes | 200 event stream | 401 |
| `POST /api/messages` | yes | 201, empty body | 400, 401 |
| `GET /` | no | static web app | 404 |

- **Cookie:** `outbox_key`, `Path=/`, `HttpOnly`, `SameSite=Strict`, no expiry
  (ends with the browser session). Not `Secure`, since traffic is HTTP.
- The key is compared in constant time.
- **Error bodies** are plain text:
  - `This link has expired. Scan the new QR code.`
  - `Scan the QR code to join.`
  - `Message is invalid or too large.`
  - `Message is empty.`
- **Send body:** `{"text": "..."}`. The whole body is limited to 1 MiB. Text that
  is only whitespace is rejected. Text is stored as sent, not trimmed.

### Data shape
There is no database. The only record is `feed.Item`:

```json
{ "id": 1, "text": "hello", "sentAt": "2026-12-25T04:34:14.006+01:00" }
```

`id` counts from 1 and restarts with each run.

### Feed (`feed.go`)
- A mutex guards the item slice and the set of subscriber channels.
- `Add(text)` appends and sends to every subscriber without blocking.
- `Subscribe()` returns a copy of the history, a channel for later items and a
  `cancel` function. Both are taken under one lock, so no item is missed or
  repeated in between.
- Each channel holds 64 items. A subscriber that fills it is removed and its
  channel closed, so it cannot stall others. The browser reconnects and gets the
  whole history.

### Event stream (`events.go`)
- Headers: `Content-Type: text/event-stream`, `Cache-Control: no-cache`.
- Sends the history, then each new item, as `data: <item JSON>` followed by a
  blank line. Flushes after each.
- Every 15s sends the comment `: keep-alive`.
- Ends when the client leaves, the host shuts down, a write fails or the
  subscriber was dropped.

## 3. Core Application Flows

### Join
1. A device opens `http://<address>:<port>/join?key=K`.
2. The host checks `K`, sets the cookie and redirects to `/`, which removes the
   key from the address bar.
3. The app opens `/api/events`; the cookie is sent automatically.

### Send and receive
1. `Composer` calls `sendMessage`, which POSTs the text.
2. The host validates it and calls `feed.Add`.
3. Every open stream, including the sender's, writes the item.
4. `useFeed` appends it unless an item with that `id` is already shown.

The sender does not add its own message locally; it appears when the host
streams it back.

### Reconnect
1. The connection drops; status becomes "Disconnected. Retrying…".
2. The browser retries by itself and the host replays the history.
3. Already shown items are skipped by `id`.

### Host restart
1. The old key is refused with 401, so the browser stops retrying.
2. Status becomes "Not joined. Scan the QR code on the host." and the composer
   is hidden. The device must open the new link.

## 4. Web App

### State
| Where | State |
|---|---|
| `useFeed` | `items`, `status` |
| `Composer` | `text`, `sending`, `failed` |
| `FeedItem` | `hint` |

There is no router, state library or CSS framework.

### Connection status

| `status` | When | Label |
|---|---|---|
| `connecting` | first load | Connecting… |
| `connected` | stream opened | Connected |
| `reconnecting` | error, browser still retrying | Disconnected. Retrying… |
| `expired` | error, stream closed for good | Not joined. Scan the QR code on the host. |

### Composer
- Placeholder "Type or paste something", two rows, not resizable.
- Send is disabled when the text is blank or a send is running.
- With a fine pointer (mouse), Enter sends and Shift+Enter adds a line. On touch
  screens Enter adds a line.
- While sending, the box is read-only. On success it clears. On failure the text
  stays and "Not sent. Check the connection and retry." is shown.

### Feed item
- The whole message is a button. Line breaks are kept and long words wrap.
- Hint: "Tap to copy", then "Copied" or "Could not copy. Select the text
  instead."
- `sentAt` is received but not shown.

### Copying (`copyText.ts`)
`navigator.clipboard` exists only on HTTPS or `localhost`. Elsewhere the app
puts the text in a hidden, read-only textarea, selects it (with
`setSelectionRange` for iOS) and runs `document.execCommand('copy')`.

## 5. Design System & Identity Standards

There is no brand palette yet. Do not assume one.

- **Colours:** browser system colours; `color-scheme: light dark` follows the
  device. The composer background is `Canvas`.
- **Font:** `system-ui, sans-serif`.
- **Layout:** one column, at most `40rem`, at least `100dvh`. The feed grows and
  the composer sticks to the bottom.
- **Spacing:** page sides `1rem`; message padding `0.75rem`, gap `0.5rem`.
- **Tone:** minimal and fast. Phone screens come first.

## 6. Development Standards

General rules are in [memory/global.md](memory/global.md).

### Naming
- Go: short lowercase package names; one concern per file.
- React: components in `PascalCase.tsx`, hooks and helpers in `camelCase.ts`,
  named exports.
- Formatting: `gofmt`; Biome with 2 spaces, single quotes, no semicolons, 80
  columns. `.editorconfig` covers the rest.

### Commands
| Command | Does |
|---|---|
| `make install` | install web packages |
| `make build` | build the web app, then `bin/outbox` with the git version |
| `make check` | Biome, typecheck, gofmt check, `go vet`, `go test` |
| `make format` | format web and Go code |
| `make dev-web` | Vite dev server |

### Build
Vite writes to `apps/host/internal/webui/dist`, which `webui.go` embeds with
`//go:embed all:dist`. So the web app must be built **before** the Go program.
Built files are not committed. `dist/.gitkeep` is, so Go compiles on a fresh
clone; Vite empties `dist`, and `public/.gitkeep` puts the file back.

Because of this, `go install` from GitHub produces a binary without the web app.

### Development
Run `bin/outbox` on port 4321 and `make dev-web`. Vite forwards `/join` and
`/api` to the host. Join using the `localhost` link with the port changed to
Vite's.

### CI
`.github/workflows/ci.yml` runs `make install build check` on pushes to `main`
and on pull requests.

### Tests
- `feed_test.go`: history then updates; a slow subscriber is dropped.
- `server_test.go`: the key is required; invalid, blank and oversized messages
  are rejected; a posted message is streamed.
- Not tested: the web app, `network` and `main`.

## 7. Known gaps and planned work

### Gaps in what is built
- **Host stop is not announced.** Devices show "Disconnected. Retrying…" until a
  new session refuses their key. The PRD asks for a session-ended notice.
- **Old messages stay on screen** after a session expires, until reload.
- **Possible hidden messages after a restart.** If a browser gets the new cookie
  (another tab joins) while an old tab is still retrying, the old tab reconnects
  and skips new messages whose `id` matches an old one. Found by reading the
  code; not reproduced.
- **The copy hint never resets** to "Tap to copy".
- **No limit on total feed size**; each message is limited to 1 MiB.

### Planned, not designed in detail
- **Files and images:** upload route, streaming to a temporary folder on disk,
  cleanup on exit and after a crash, previews, progress and cancel. `Item` will
  need to describe a file.
- **Devices:** automatic names with renaming, a connected list, sending to one
  device.
