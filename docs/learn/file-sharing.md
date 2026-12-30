# File sharing

Any file can be sent. The host stores it, decides from its contents how it may
be shown, and tells every device.

## Sources (read 2026-12-30)

Browser APIs, from MDN:
[upload](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/upload),
[progress](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequestUpload/progress_event),
[abort](https://developer.mozilla.org/en-US/docs/Web/API/XMLHttpRequest/abort),
[video](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video),
[Content-Disposition](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Disposition).

Go: `go doc net/http.ServeContent`, and the source of `DetectContentType` in
Go 1.27.5 (`net/http/internal/sniff.go`).

No new package was added.

## Design decisions

| Decision | Why |
|---|---|
| One route for all files | One upload path to understand and test |
| The host decides the `kind` | What a device claims cannot be trusted |
| A short list of types that may open | Anything else could run scripts as the viewer |
| `XMLHttpRequest`, with listeners added before `open()` | It reports upload progress. MDN says browsers often need that order |
| One queue | Two picks in a row still arrive in order, with one progress bar |
| Cancel stops one file | The others may still be wanted |

## What differs from the docs

Go recognises an MP4 only when it lists an `mp4` brand. iPhone `.mov` files
(brand `qt`) and MP4s that list only `isom` come back as unknown, so
`detectPhoneVideo` checks the brand itself.

## Building on it

- To let another type open in the browser, add it to `viewableTypes`. Be sure it
  cannot run scripts.
- To show it in its own way, add a `Kind`, then a bubble in `FeedEntry.tsx`.

## Tested

Go tests, and headless Chromium on Linux: order, sizes, playing a WebM video,
saving, HTML never opening, progress, cancelling, an unplayable video and losing
the host during an upload. A 1 GB upload and download on the same computer kept
the host under 10 MB of memory.

## Unverified

- Real phones, and playing real iPhone and Android videos. Go tests use only the
  first bytes of those formats.
- iPhone photos. The picker no longer asks for JPEG, so HEIC photos may arrive as
  HEIC, shown as a plain file. To check, send one from the photo library.
- What a device shows if the host's disk fills up during an upload.
- Dropping a folder. It is not supported, and the message may be unclear.
