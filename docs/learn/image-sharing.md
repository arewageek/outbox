# Image sharing

A device uploads an image to the host, which saves it to disk and adds a feed
item pointing to it. Other devices load it from the host.

## Sources (read 2026-12-29)

- React (official site from its npm registry entry):
  [input](https://react.dev/reference/react-dom/components/input),
  [useEffectEvent](https://react.dev/reference/react/useEffectEvent),
  [useEffect](https://react.dev/reference/react/useEffect)
- Tailwind CSS:
  [object-fit](https://tailwindcss.com/docs/object-fit)
- Go standard library: `go doc net/http.DetectContentType`, which implements
  the [MIME sniffing standard](https://mimesniff.spec.whatwg.org/)

No new package was added.

## Grouping (read 2026-12-30)

Tailwind CSS: [grid-template-columns](https://tailwindcss.com/docs/grid-template-columns),
[grid-column](https://tailwindcss.com/docs/grid-column),
[aspect-ratio](https://tailwindcss.com/docs/aspect-ratio).

- The group tag travels with each upload, so images still arrive one by one.
- "Save all" clicks one download link per image. A ZIP would be a single
  download, but phones need it unzipped before the photos can be used.
- Unverified: whether phone browsers allow several downloads from one tap.
  iPhone Safari may keep only one. To check, send three photos and tap
  "Save all". If it fails, serve a ZIP from the host with Go's `archive/zip`.

## Viewer (read 2026-12-30)

- React: [useRef](https://react.dev/reference/react/useRef) for the dialog
  element.
- Browser APIs, not a package: MDN
  [dialog](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog)
  and its
  [close event](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/close_event).
  A modal dialog makes the page behind it inert, and closes on Esc or a phone's
  back or dismiss gesture.
- `onClose` checks that the dialog is still closed, because React's development
  mode runs the effect's cleanup and setup once extra.
- Unverified: the back gesture on real phones.
- Known limit: while the first photo of a group is being viewed, the arrival of
  the second closes the viewer, because the single bubble becomes a group.

## Design decisions

| Decision | Why |
|---|---|
| Raw request body, not a multipart form | One file per request needs no parsing and streams to disk |
| Type detected from the content | The type a device claims cannot be trusted |
| `os.Root` for the folder | It refuses paths that lead outside it |
| One folder per port | Only one host can hold a port, so leftovers are safe to delete |
| `useEffectEvent` for paste and drop | The listeners are added once but always call the latest handler |
| Fixed preview height | The feed does not jump while images load. Small images are enlarged |
| `object-cover` on the preview | No empty strips around wide or tall images. Their edges are cropped in the preview only |

## Building on it

- More file types: extend `imageTypes` in `server/images.go`. Anything a browser
  could run, such as HTML or SVG, must be sent as a download, not shown.
- Video and other files can reuse `storage.Store`.
- Progress and cancel need `XMLHttpRequest` in `sendImage.ts`, or another way to
  observe the upload. Check the documentation first.

## Tested

Go tests, and headless Chromium on Linux: picking, pasting, dropping, refusing
a text file, loading the image and deleting the folder on stop. Picking, paste
and drop were simulated with events created in the page.

## Unverified

- Real phones. In particular, whether iPhone Safari converts HEIC photos to JPEG
  when they are picked. If not, they are refused. To check, send one.
- Long-press to copy or save on phones.
