import { useState } from 'react'
import { DownloadIcon } from '../Icons'
import { Bubble, BubbleFooter } from './Bubble'
import { ImageViewer } from './ImageViewer'
import { fileUrl, type SharedFile } from './sharedFile'
import type { Item } from './useFeed'

// Some browsers drop downloads that are started all at once.
const downloadGapMs = 300

async function saveAll(images: SharedFile[]) {
  for (const image of images) {
    const link = document.createElement('a')
    link.href = fileUrl(image)
    link.download = image.name
    link.click()
    await new Promise((resolve) => setTimeout(resolve, downloadGapMs))
  }
}

export function ImageGroup({ items }: { items: Item[] }) {
  const images = items.flatMap((item) => (item.file ? [item.file] : []))
  const [first] = items
  const oddCount = images.length % 2 === 1
  const [viewing, setViewing] = useState<number | null>(null)

  return (
    <Bubble mine={first.mine} className="w-80 overflow-hidden ring-hairline">
      <ul className="m-0 grid list-none grid-cols-2 gap-0.5 p-0">
        {images.map((image, index) => {
          const wide = oddCount && index === 0
          const { name } = image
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
                  src={fileUrl(image)}
                  alt={name}
                  className="h-full w-full object-cover"
                />
              </button>
              <a
                href={fileUrl(image)}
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
      <BubbleFooter sentAt={first.sentAt}>
        <button
          type="button"
          onClick={() => saveAll(images)}
          className="inline-flex min-h-6 cursor-pointer items-center font-medium text-accent pointer-coarse:min-h-11"
        >
          Save all ({images.length})
        </button>
      </BubbleFooter>
      {viewing !== null && (
        <ImageViewer
          images={images}
          index={viewing}
          onIndexChange={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
    </Bubble>
  )
}
