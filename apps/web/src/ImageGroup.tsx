import { useState } from 'react'
import { formatTime } from './formatTime'
import { DownloadIcon } from './Icons'
import { ImageViewer, imageUrl } from './ImageViewer'
import type { Item, SharedImage } from './useFeed'

// Some browsers drop downloads that are started all at once.
const downloadGapMs = 300

async function saveAll(images: SharedImage[]) {
  for (const image of images) {
    const link = document.createElement('a')
    link.href = imageUrl(image)
    link.download = image.name || 'image'
    link.click()
    await new Promise((resolve) => setTimeout(resolve, downloadGapMs))
  }
}

export function ImageGroup({ items }: { items: Item[] }) {
  const images = items.flatMap((item) => (item.image ? [item.image] : []))
  const [first] = items
  const oddCount = images.length % 2 === 1
  const [viewing, setViewing] = useState<number | null>(null)

  return (
    <li
      className={`flex min-w-0 animate-message-in ${first.mine ? 'justify-end' : ''}`}
    >
      <figure
        className={`m-0 w-80 max-w-[88%] overflow-hidden rounded-[15px] ring-1 ring-hairline ${first.mine ? 'rounded-br-[4px] bg-own' : 'rounded-bl-[4px] bg-surface'}`}
      >
        <ul className="m-0 grid list-none grid-cols-2 gap-0.5 p-0">
          {images.map((image, index) => {
            const wide = oddCount && index === 0
            const name = image.name || 'image'
            return (
              <li
                key={image.id}
                className={`relative ${wide ? 'col-span-2 aspect-[2/1]' : 'aspect-square'}`}
              >
                <button
                  type="button"
                  onClick={() => setViewing(index)}
                  className="absolute inset-0 cursor-pointer"
                >
                  <img
                    src={imageUrl(image)}
                    alt={name}
                    className="h-full w-full object-cover"
                  />
                </button>
                <a
                  href={imageUrl(image)}
                  download={name}
                  aria-label={`Save ${name}`}
                  className="absolute right-1 bottom-1 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white pointer-coarse:h-11 pointer-coarse:w-11"
                >
                  <DownloadIcon />
                </a>
              </li>
            )
          })}
        </ul>
        <figcaption className="flex items-center justify-between gap-3 px-3 py-1 text-[11px] leading-4">
          <button
            type="button"
            onClick={() => saveAll(images)}
            className="inline-flex min-h-6 cursor-pointer items-center font-medium text-accent pointer-coarse:min-h-11"
          >
            Save all ({images.length})
          </button>
          <time dateTime={first.sentAt} className="text-subtle tabular-nums">
            {formatTime(first.sentAt)}
          </time>
        </figcaption>
      </figure>
      {viewing !== null && (
        <ImageViewer
          images={images}
          index={viewing}
          onIndexChange={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
    </li>
  )
}
