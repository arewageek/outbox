import { type KeyboardEvent, type MouseEvent, useEffect, useRef } from 'react'
import { ChevronIcon, CloseIcon, DownloadIcon } from '../Icons'
import type { SharedImage } from './useFeed'

export function imageUrl(image: SharedImage): string {
  return `/api/images/${image.id}`
}

type ImageViewerProps = {
  images: SharedImage[]
  index: number
  onIndexChange: (index: number) => void
  onClose: () => void
}

const buttonClass =
  'flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:cursor-default disabled:opacity-25'

/** Shows one image full screen, with arrows to reach the others. */
export function ImageViewer({
  images,
  index,
  onIndexChange,
  onClose,
}: ImageViewerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const image = images[index]
  const name = image.name || 'image'
  const several = images.length > 1
  const hasPrevious = index > 0
  const hasNext = index < images.length - 1

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  function close() {
    dialogRef.current?.close()
  }

  function handleKey(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft' && hasPrevious) onIndexChange(index - 1)
    if (event.key === 'ArrowRight' && hasNext) onIndexChange(index + 1)
  }

  // The empty space around the image closes the viewer.
  function handleBackgroundClick(event: MouseEvent) {
    if (event.target === event.currentTarget) close()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={name}
      // Esc and the phone's back gesture close the dialog by themselves. The
      // check skips the event left over when React re-runs the effect above.
      onClose={(event) => {
        if (!event.currentTarget.open) onClose()
      }}
      onKeyDown={handleKey}
      className="m-0 h-dvh max-h-none w-screen max-w-none border-0 bg-black/95 p-0 text-white"
    >
      <div className="flex h-full flex-col pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]">
        <div className="flex items-center gap-2 p-2">
          <button
            type="button"
            aria-label="Close"
            onClick={close}
            className={buttonClass}
          >
            <CloseIcon />
          </button>
          <span className="text-sm tabular-nums" aria-live="polite">
            {several && `${index + 1} / ${images.length}`}
          </span>
          <a
            href={imageUrl(image)}
            download={name}
            aria-label={`Save ${name}`}
            className={`ml-auto ${buttonClass}`}
          >
            <DownloadIcon />
          </a>
        </div>

        {/* biome-ignore lint/a11y/noStaticElementInteractions: Esc and the Close button do the same from the keyboard */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: as above */}
        <div
          onClick={handleBackgroundClick}
          className="flex min-h-0 flex-1 items-center justify-center p-2"
        >
          <img
            src={imageUrl(image)}
            alt={name}
            className="max-h-full max-w-full object-contain"
          />
        </div>

        {several && (
          <div className="flex justify-center gap-6 p-2">
            <button
              type="button"
              aria-label="Previous image"
              disabled={!hasPrevious}
              onClick={() => onIndexChange(index - 1)}
              className={buttonClass}
            >
              <ChevronIcon />
            </button>
            <button
              type="button"
              aria-label="Next image"
              disabled={!hasNext}
              onClick={() => onIndexChange(index + 1)}
              className={buttonClass}
            >
              <ChevronIcon className="rotate-180" />
            </button>
          </div>
        )}
      </div>
    </dialog>
  )
}
