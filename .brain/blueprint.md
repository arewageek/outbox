# Technical Blueprint

> A **Go** program serves a **React** web app and relays text and files between
> browsers. Devices send with HTTP POST and receive over Server-Sent Events.
> The feed lives in memory and files on disk, both only for the session. The
> build is a single binary.
>
> Everything here describes the code as it is. Planned work is only in
> [section 7](#7-known-gaps-and-planned-work).

## 1. Technical Stack & Architecture

| Part | Choice |
|---|---|
| Host | Go 1.27, standard library `net/http` |
| Go dependencies | `github.com/mdp/qrterminal/v3` (terminal QR code), `github.com/pion/mdns/v2` and `golang.org/x/net` (name on the local network) |
| Web | React 19, TypeScript 7 (strict), Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`) |
| Web lint and format | Biome 2.6.12 |
| Packages | pnpm 11.5.2, Node 24 (`.nvmrc`) |
| Database, cache | None. A Go slice in memory, shared files in the user cache folder |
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
│   ├── cmd/outbox/
│   │   ├── main.go            options and commands
│   │   ├── run.go             startup and shutdown, plus tests
│   │   ├── join.go            join addresses, QR code
│   │   ├── devices.go         where devices are saved, `outbox forget`
│   │   └── web.go             serves the built web app, or proxies to Vite
│   └── internal/
│       ├── browser/           opens the default browser
│       ├── feed/              items and subscribers, plus tests
│       ├── devices/           remembered devices, plus tests
│       ├── storage/           shared files on disk, plus tests
│       ├── network/
│       │   ├── name.go        the name devices use, plus tests
│       │   ├── announce.go    makes the name work on the local network
│       │   └── address.go     finds the local network address
│       ├── server/
│       │   ├── server.go      routes
│       │   ├── auth.go        join, session key, key check
│       │   ├── remember.go    lets a device in without scanning
│       │   ├── onetimekey.go  key that joins one device
│       │   ├── joinlink.go    join link and QR code for the web app
│       │   ├── messages.go    POST a message
│       │   ├── files.go       upload and download files
│       │   ├── filetype.go    which files are safe to show
│       │   ├── events.go      event stream
│       │   └── *_test.go
│       └── webui/             embeds dist/ (the built web app)
└── web/
    ├── index.html             mounts #root, loads src/main.tsx
    ├── vite.config.ts         build output
    ├── public/.gitkeep        see Build
    └── src/
        ├── main.tsx           renders App, loads styles
        ├── App.tsx            puts the header, feed and composer together
        ├── Header.tsx         title bar
        ├── StatusIndicator.tsx connection status
        ├── DeviceMenu.tsx     opens from the connection status
        ├── AddDevice.tsx      QR code and "Copy link" button
        ├── EmptyFeed.tsx      start page, until something is shared
        ├── ForgetDevice.tsx   lets a remembered device forget itself
        ├── fetchJoinLink.ts   gets the link and QR code
        ├── RememberPrompt.tsx asks once whether to remember this device
        ├── rememberDevice.ts  asks the host to remember or forget
        ├── promptDeclined.ts  keeps "Not now" for the session
        ├── Icons.tsx          minimal inline SVG stroke icons
        ├── styles.css
        ├── feed/              what is shown
        │   ├── useFeed.ts         event stream, items, status
        │   ├── useFeedScroll.ts   keeps the newest in view, counts unseen
        │   ├── groupItems.ts      puts images sent together into one entry
        │   ├── sharedFile.ts      a shared file and its address
        │   ├── FeedEntry.tsx      picks the bubble for an entry
        │   ├── Bubble.tsx         side, shape and footer shared by all bubbles
        │   ├── TextBubble.tsx     text, collapse, copy, time
        │   ├── LinkedText.tsx     text with clickable links
        │   ├── ImageBubble.tsx    one image, Save
        │   ├── ImageGroup.tsx     images sent together, Save all
        │   ├── ImageViewer.tsx    full screen view
        │   ├── VideoBubble.tsx    video player, Save
        │   ├── FileBubble.tsx     any other file: name, size, Save
        │   ├── SaveLink.tsx       the Save link in a bubble
        │   ├── formatSize.ts      size shown on files
        │   ├── useCopy.ts         copies and reports the result
        │   ├── copyText.ts        clipboard with fallback
        │   ├── parseText.ts       URL linkifier and single-URL detector
        │   └── formatTime.ts      time shown on bubbles
        └── composer/          what is sent
            ├── Composer.tsx       auto-growing input pill, IME-safe send
            ├── AttachButton.tsx   file picker
            ├── Notice.tsx         error and connection messages
            ├── useFocusOnType.ts  typing anywhere focuses the text box
            ├── usePasteAndDrop.ts files pasted or dropped on the page
            ├── useFileSender.ts   queue, progress, cancel and errors
            ├── UploadProgress.tsx file being sent, with Cancel
            ├── sendFile.ts        upload one file
            └── sendMessage.ts     POST helper
```

## 2. Host

### Startup (`main.go`, `run.go`, `join.go`)
1. Flags: `--port` (default 4321), `--name` (default `outbox-<computer name>`),
   `--host` (address to use instead of the name), `--dev-server` (development
   only, see Development), `--no-browser`, `--keep-open` (wait for
   Enter after an error) and `--version`.
2. Choose the web app handler (`web.go`): the embedded files, with a warning if
   there is no `index.html`, or a reverse proxy to `--dev-server`,
   once Vite answers there.
3. Listen on all interfaces at the port. If another program answers there, say
   that the port is taken. Then create the folder for shared files.
4. Choose the addresses for the join link (`joinHosts`): only `--host` if given.
   Otherwise the name, with the detected address as a backup.
   `network.LANAddress()` "connects" over UDP to `192.0.2.1:9`. Nothing is sent;
   the system just picks the local address it would use. With a VPN this may be
   the wrong one.
5. Create the session key and a one-time key with `crypto/rand.Text()`. They are
   new on every run.
6. Start the server with `ReadHeaderTimeout` 10s. There is no write timeout,
   because event streams stay open.
7. Print the version, a QR code (half blocks, error level L), the join link, the
   backup link and a `localhost` link. Then open a `localhost` link with the
   one-time key in the default browser, unless `--no-browser` is given.
8. On Ctrl+C, SIGTERM or SIGHUP (terminal closed), the server's base context is
   cancelled, which ends the event streams. `Shutdown` waits up to 3s, cuts off any uploads still running,
   deletes the shared files and prints "Session ended.".

Errors go to stderr as `outbox: ...` with exit code 1.

`version` is `dev` unless `packaging/build-host.sh` sets it from the release tag.

### Name on the local network (`name.go`, `announce.go`)
- mDNS lets devices look up names ending in `.local` with no DNS server. The
  package answers for the name on every network the computer is connected to.
- Before using a name, the host asks the network for it. If another computer
  answers, the host leaves the name alone and uses its address instead. Several
  hosts on one computer may share a name, on different ports.
- Every 5s it checks its own addresses. When they change, it checks the name and
  announces it again.
- This avoids accidents, not attacks: anyone on the network can claim a name.

### HTTP API

| Route | Key needed | Success | Failure |
|---|---|---|---|
| `GET /join?key=K` | checks `K` | 303 to `/`, sets cookie | 401 |
| `GET /api/events` | yes | 200 event stream | 401 |
| `POST /api/messages` | yes | 201, empty body | 400, 401 |
| `POST /api/files?name=N&group=G` | yes | 201, empty body | 400, 401, 500 |
| `GET /api/files/{id}` | yes | 200 the file, 206 a part | 401, 404, 500 |
| `GET /api/join-link` | yes | 200, JSON: `link`, `qr` (PNG in base64) | 401, 500 |
| `POST /api/remember` | yes | 204, sets cookies | 401, 500 |
| `DELETE /api/remember` | yes | 204, sets cookies | 401, 500 |
| `GET /` | no | static web app | 404 |

- **Device cookie:** `outbox_device`, a random ID set at join if absent, with
  the same attributes. Each device receives items with `"mine": true` for its
  own. A "device" here is a browser at one address.
- **Cookie:** `outbox_key`, `Path=/`, `HttpOnly`, `SameSite=Strict`, no expiry
  (ends with the browser session). Not `Secure`, since traffic is HTTP.
- Keys are compared in constant time.
- **One-time key** (`onetimekey.go`): joins one device, then stops working. The
  browser on the host is opened with it, because other accounts on the computer
  can see that link.
- **Other sites:** `/api` answers 403 to a `POST` or `DELETE` from another site or
  port (`http.CrossOriginProtection`), because browsers share cookies between
  ports.
- **Error bodies** are plain text:
  - `This link has expired. Scan the new QR code.`
  - `Scan the QR code to join.`
  - `Message is invalid or too large.`
  - `Message is empty.`
  - `The upload was interrupted.`
  - `Could not save the file.`
  - `Could not read the file.`
  - `Could not create the QR code.`
  - `Could not remember this device.`
  - `Could not forget this device.`
- **Send body:** `{"text": "..."}`. The whole body is limited to 1 MiB. Text that
  is only whitespace is rejected. Text is stored as sent, not trimmed.

### Files (`files.go`, `filetype.go`, `storage.go`)
- The upload is the raw request body, written straight to disk. A cut-off or
  cancelled upload is deleted. There is no size limit beyond disk space.
- The type is detected from the first 512 bytes, never from what the device
  claims. It gives each file a `kind`: `image`, `video` or `other`.
- JPEG, PNG, GIF, WebP, MP4, WebM and QuickTime open in the browser. Everything
  else, including HTML and SVG, is sent as a download, because it could run
  scripts as the person viewing it.
- Go does not recognise iPhone and some Android videos, so `filetype.go` does.
- Downloads are sent with `nosniff`. Partial requests work, for seeking.
- `storage.Store` writes to `<user cache>/outbox/<port>` with random IDs, and
  uses `os.Root` so an ID cannot reach outside it. The folder is emptied at
  start (after the port is bound) and deleted on exit.

### Data shape
There is no database. The only record is `feed.Item`:

```json
{ "id": 1, "text": "hello", "sentAt": "2026-12-25T04:34:14.006+01:00" }
{ "id": 2, "text": "", "file": { "id": "K7Q…", "name": "cat.png",
  "kind": "image", "size": 48213, "group": "…" },
  "sentAt": "2026-12-29T13:39:00+01:00" }
```

`id` counts from 1 and restarts with each run.

### Feed (`feed.go`)
- Each item records its sender, which is never sent to devices.
- A mutex guards the item slice and the set of subscriber channels.
- `AddText(sender, text)` and `AddFile(sender, file)` number the item, append it and send it
  to every subscriber without blocking.
- `Subscribe()` returns a copy of the history, a channel for later items and a
  `cancel` function. Both are taken under one lock, so no item is missed or
  repeated in between.
- Each channel holds 64 items. A subscriber that fills it is removed and its
  channel closed, so it cannot stall others. The browser reconnects and gets the
  whole history.

### Event stream (`events.go`)
- Headers: `Content-Type: text/event-stream`, `Cache-Control: no-cache`.
- Every event has a name:

| Event | Sent | Data |
|---|---|---|
| `session` | first, on every connection | JSON: `id`, random and new on each run; `remembered` |
| `item` | the history, then each new item | item JSON |
| `ended` | when the host shuts down | none |

- `session` also makes clients see the stream as open at once, instead of
  waiting for the first keep-alive.
- Every 15s sends the comment `: keep-alive`.
- Ends when the client leaves, the host shuts down, a write fails or the
  subscriber was dropped.

## 3. Core Application Flows

### Join
1. A device opens `http://<address>:<port>/join?key=K`.
2. The host checks `K`, sets the cookie to the session key and redirects to `/`, which removes the
   key from the address bar.
3. The app opens `/api/events`; the cookie is sent automatically.

### Add another device
1. While the feed is empty, every device shows the QR code on the start page.
   After that, tapping "Connected" opens it in `DeviceMenu`.
2. `AddDevice` loads `/api/join-link`. "Copy link" copies the same link.
3. The other device joins as above. The link stops working when the host stops.

### Send and receive
1. `Composer` calls `sendMessage`, which POSTs the text.
2. The host validates it and calls `feed.AddText`.
3. Every open stream, including the sender's, writes the item.
4. `useFeed` appends it unless an item with that `id` is already shown.

The sender does not add its own message locally; it appears when the host
streams it back.

### Send a file
1. The picker, a paste or a drop gives files to `useFileSender`.
2. They join one queue. `sendFile` uploads them one at a time, in order.
3. The host stores each file and calls `feed.AddFile`.
4. Every device gets the item, and shows it by its `kind`.

`UploadProgress` shows the file being sent, how far it has got and how many are
waiting. Cancel stops that file and the next one starts. A failed file shows why
and does not stop the rest.

### Reconnect
1. The connection drops; status becomes "Reconnecting…".
2. The browser retries by itself and the host replays the history.
3. Already shown items are skipped by `id`.

### Remember a device
1. Once something is shared, a card above the composer asks "Skip scanning next
   time?". "Not now" hides it for the session. "Remember" sends `POST /api/remember`. The host creates a
   random key, saves its hash with the date, and sets it as the `outbox_remember`
   cookie for 30 days. The device cookie then lasts as long.
2. `requireKey` accepts either the session key or a remembered key.
3. Every time a remembered device connects, its 30 days start again.
4. On a remembered device, tapping "Connected" opens a menu with "Forget this
   device". It sends `DELETE /api/remember`, which removes the key from the host
   and the device. The device keeps this session's key, so it can stay until the
   host stops.
5. `outbox forget` forgets every device by deleting the file. The host reads it
   for every check, so a running host notices too. A page that is already open
   keeps its stream until it reconnects or the host stops.
6. If the file cannot be read, remembered devices have to scan, and the host
   prints why. `outbox forget` also clears a damaged file.

The file is `outbox/devices.json` in the user's config folder, readable only by
the user. It is the only thing kept between sessions.

### Host stop
1. Ctrl+C makes the host send `ended` on every stream before it closes.
2. The web app shows "Session ended". Items stay readable, and the composer
   becomes a notice: a remembered device is told that it rejoins by itself,
   others to open Outbox and scan the new code.
3. The browser keeps trying to reconnect in the background.

A crash, a power cut or a sleeping phone means no `ended` arrives. The device
shows "Reconnecting…" until a new session answers.

### Host restart
1. A remembered device gets back in by itself, if its page is still open.
2. Any other device is refused with 401 and stops trying. It shows the
   same notice.
3. If the same browser joined again in another tab, the new cookie lets the old
   tab in too.
4. A device that gets in sees a different `session`, so it clears the old items
   and shows the new session from the start.

## 4. Web App

### State
| Where | State |
|---|---|
| `useFeed` | `items`, `session`, `status`, `remembered` |
| `RememberPrompt` | `state`, `declined` |
| `useFeedScroll` | `unseenCount` (plus scroll refs) |
| `Composer` | `text`, `sending`, `failed` |
| `useFileSender` | `upload`, `error` (plus the queue) |
| `useCopy` | `copyState` |
| `TextBubble` | `expanded` (in `LongText`) |
| `ImageBubble`, `ImageGroup` | `viewing` |
| `VideoBubble` | `canPlay` |

There is no router or state library. Styling uses Tailwind CSS v4 via
`@tailwindcss/vite` with semantic CSS custom properties mapped in `@theme inline`.

### Connection status

| `status` | When | Topbar pill |
|---|---|---|
| `connecting` | first load | Connecting… |
| `connected` | stream opened | Connected |
| `reconnecting` | error, browser still retrying | Reconnecting… |
| `expired` | error, stream closed for good | Session ended |

### Feed & scrolling (`App.tsx`, `Header.tsx`, `StatusIndicator.tsx`, `useFeedScroll.ts`)
- Slim `48px` sticky top bar carries the geometric `OutboxMark`, title, and a
  minimal colored dot + status label.
- An empty feed shows the start page on every device: a heading, one line on
  what to do, and the QR code. It is one centered column on phones and two
  columns from `sm` up. The top bar has no line under it there, and "Connected"
  opens a menu only on remembered devices, to forget them.
- Messages anchor at the bottom (`mt-auto`, tight `6px` gap) right above the
  composer for effortless one-handed phone scanning.
- Late joiners jump straight to the bottom on initial replay. New items smoothly
  scroll into view when near the bottom or immediately after sending; if the
  user has scrolled up, a floating "New message" / "N new messages" pill
  appears above the composer without hijacking scroll.

### Composer (`Composer.tsx`)
- Compact single-line rounded input pill (`Message`) hovering over a soft bottom
  canvas gradient with safe-area padding, with a circular Send button nested
  inside the right edge.
- Auto-grows vertically via CSS `field-sizing: content` up to 8 lines
  (gracefully falling back to a resizable field).
- Drafting stays enabled while connecting/reconnecting, while Send is disabled
  until connected (showing a calm status notice above the composer).
- Typing any printable key (excluding Space) or pressing `Ctrl+V` / `Cmd+V`
  anywhere on the page focuses and highlights the composer automatically so the
  first keystroke or paste lands directly in the box.
- With a fine pointer (mouse), Enter sends (guarded against IME composition,
  including Safari's `compositionend` timing) and Shift+Enter adds a line. On
  touch screens Enter adds a line (`enterKeyHint="enter"`).
- While sending, the box is read-only. On success it clears and scrolls to the
  bottom. On failure the text stays and "Not sent. Check your connection and try
  again." is shown.

### Bubbles (`Bubble.tsx`)
- `Bubble` sets the side, colour and corners. Every kind of item is shown in one.
- `BubbleFooter` holds the save action and the time.

### Image item (`ImageBubble.tsx`)
- A preview of fixed height, so the feed does not jump while images load. Small
  images are enlarged. The preview fills its frame, so very wide or very tall
  images are cropped; the full view shows everything.
- Tapping it opens the viewer. Save downloads it under its
  original name. The time sits opposite.
- The picker button is at the left of the composer. Pasting or dropping works
  anywhere on the page.

### Video (`VideoBubble.tsx`)
- Plays in the feed with the browser's own controls. If the browser cannot show
  the format, the bubble says so and still offers Save.

### Other files (`FileBubble.tsx`)
- Name, size and Save. They are never opened in the page.

### Image group (`ImageGroup.tsx` & `groupItems.ts`)
- One pick, paste or drop is one group: every upload carries the same `group`.
  The host stores it and does not interpret it.
- Each image is still its own feed item, so it appears as it arrives and one
  failure does not stop the rest. The web app collects them, at the position of
  the first, even if another device's item arrived in between.
- Two or more show as a two-column grid of squares. With an odd number the first
  spans both. Each tile opens the viewer and has its own Save button.
- "Save all" starts one download per image, 300ms apart.

### Image viewer (`ImageViewer.tsx`)
- A modal `<dialog>` filling the screen, showing the whole image.
- Close button, Esc, the phone's back gesture or a tap beside the image close it.
- Save downloads the image shown. In a group, arrow buttons and keys move
  between images, with a counter.

### Text bubble (`TextBubble.tsx`, `LinkedText.tsx` & `parseText.ts`)
- Tight, content-sized chat bubbles (`w-fit`, `max-w-[88%] sm:max-w-[82%]`)
  with hairline rings so message text stays natively selectable and `http(s)`
  URLs are rendered as clickable links (stripping trailing punctuation while
  preserving balanced brackets).
- The `11px` `<time>` sits inline at the trailing edge of the text (no stacked
  footer row). Tapping non-link bubble text (when no text is selected) copies
  immediately and swaps the inline timestamp in-place to emerald `✓ Copied` for
  1.6s with zero layout shift.
- An adjacent icon-only Copy `<button>` sits horizontally outside the bubble
  (desktop hover/focus reveal, keyboard-accessible on all devices, and visible
  next to standalone-URL bubbles on touch screens so links can be either opened
  or copied with one tap).
- Long messages (> 12 lines or > 800 characters) collapse with a soft gradient
  fade and a compact inline `Show all N lines` / `Show less` toggle; copying
  always copies the full text.

### Copying (`copyText.ts`)
`navigator.clipboard` exists only on HTTPS or `localhost`. Elsewhere the app
puts the text in a hidden, read-only textarea, selects it (with
`setSelectionRange` for iOS) and runs `document.execCommand('copy')`.

## 5. Design System & Identity Standards

There is no brand colour palette yet; the UI uses an intentionally neutral
alabaster-and-ink / obsidian-and-zinc hierarchy so shared photos and videos
remain visually clear.

- **Theme & tokens (`styles.css`):** Tailwind CSS v4 (`@import 'tailwindcss'` +
  `@theme inline`) with automatic light/dark via
  `<meta name="color-scheme" content="light dark">`, `color-scheme: light dark`,
  and CSS custom properties with `@media (prefers-color-scheme: dark)`.
  - Light: warm stone canvas (`#f6f6f4`), white bubbles (`#ffffff`), ink
    primary controls (`#141416`).
  - Dark: obsidian matte canvas (`#0c0c0e`), lifted slate bubbles (`#17171b`),
    crisp zinc controls (`#f4f4f5`).
  - Own items: on the right, soft blue (`--own`, `#e3ecfd` light, `#1d2a47`
    dark), pointed corner and Copy button mirrored. Others stay on the left.
  - Semantic accents reserved for meaning: emerald (connected/copied), amber
    (connecting/reconnecting), crimson (expired/errors), blue (links & focus).
- **Typography:** Offline system sans stack (`system-ui`, `-apple-system`,
  `'Segoe UI'`, `sans-serif`), tabular numerals for timestamps, `text-wrap`
  `pretty`.
- **Layout:** Single column (`max-width: 40rem`, `min-height: 100dvh`), slim
  `48px` sticky top bar, bottom-anchored compact bubble stream, and a slim
  floating bottom composer with `viewport-fit=cover` safe-area insets and
  matching `scroll-padding`.
- **Touch & motion:** Minimum `44px` interactive targets on `@media (pointer: coarse)`
  (`pointer-coarse:`), subtle desktop hover reveal (`pointer-fine:`), clear
  `:focus-visible` outlines, tactile press scale, and `prefers-reduced-motion`
  guards on all animations.

## 6. Development Standards

General rules are in [memory/global.md](memory/global.md).

### Naming
- Go: short lowercase package names; one concern per file.
- React: `feed/` is what is shown, `composer/` is what is sent. Components in
  `PascalCase.tsx`, hooks and helpers in `camelCase.ts`,
  named exports.
- Formatting: `gofmt`; Biome with 2 spaces, single quotes, no semicolons, 80
  columns. `.editorconfig` covers the rest.

### Commands
| Command | Does |
|---|---|
| `make install` | install web packages |
| `make build` | build the web app, then `bin/outbox`, whose version is `dev` |
| `make check` | Biome, typecheck, gofmt check, `go vet`, `go test` |
| `make format` | format web and Go code |
| `make dev` | Vite behind the host, one link |

### Build
Vite writes to `apps/host/internal/webui/dist`, which `webui.go` embeds with
`//go:embed all:dist`. So the web app must be built **before** the Go program.
Built files are not committed. `dist/.gitkeep` is, so Go compiles on a fresh
clone; Vite empties `dist`, and `public/.gitkeep` puts the file back.

Because of this, `go install` from GitHub produces a binary without the web app.

### Development
`make dev` starts Vite on `DEV_PORT` (5173) and the host on `PORT` (4321) with
`--dev-server`. The host forwards web app requests, including the live reload
WebSocket, to Vite, so the printed link and QR code work unchanged.

### CI
`.github/workflows/ci.yml` runs `make install build check` on pushes to `main`
and on pull requests.

### Releases
`.github/workflows/release.yml` runs on version tags. `release-version.sh`
refuses a tag that is not like `v0.1.0`, or that is not on `main`. For each
system it then runs `packaging/<system>/build.sh VERSION` and `test.sh VERSION`,
which installs Outbox, checks its version, opens it and waits for the web app.
Last, it makes a draft release.
Pull requests that touch the host or `packaging/` build and test only.

| System | File | Opens in a terminal through |
|---|---|---|
| `windows` | `Outbox-Setup.exe` | a Start menu shortcut |
| `mac` | `Outbox.dmg` | `open-in-terminal`, which opens `Outbox.command` |
| `ubuntu` | `outbox.deb` | `Terminal=true` in `outbox.desktop` |

All of them pass `--keep-open`, so the window stays open after an error.
See [releases.md](../docs/learn/releases.md).

### Tests
- `feed_test.go`: history then updates; a slow subscriber is dropped.
- `auth_test.go`: the one-time key joins one device; other sites cannot post.
- `server_test.go`: the key is required; invalid, blank and oversized messages
  are rejected; a posted message is streamed.
- `devices_test.go`: devices survive a restart, expire and can be forgotten,
  alone or all at once; keys are not stored; a damaged file is reported.
- `run_test.go`: a taken port is explained; other errors are kept.
- `joinlink_test.go`: a joined device gets the link and QR code; strangers do not.
- `remember_test.go`: only remembered devices join the next session;
  a device can forget itself.
- `events_test.go`: only the sender sees an item as its own; each run has its own
  session, sent at once; devices are told when the host stops.
- `files_test.go`: a shared file downloads unchanged; only known images and
  videos open in the browser; the key is required.
- `storage_test.go`: leftovers and the folder are removed; a failed save keeps
  nothing; an ID cannot leave the folder.
- `web_test.go`: requests are forwarded to the dev server.
- `name_test.go`: text becomes a valid name.
- Not tested: the web app, `announce.go`, `address.go`,
  `join.go` and most of `run.go`.

## 7. Known gaps and planned work

### Gaps in what is built
- **Old messages stay on screen** after a session ends, until reload. This is
  intended, so they can still be copied.
- **No limit on total feed size**; each message is limited to 1 MiB, and files
  only by disk space.

### Planned, not designed in detail
- **Devices:** automatic names with renaming, a connected list, sending to one
  device.
