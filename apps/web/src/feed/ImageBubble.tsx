import { useState } from 'react'
import { Bubble, BubbleFooter } from './Bubble'
import { ImageViewer, imageUrl } from './ImageViewer'
import type { Item, SharedImage } from './useFeed'

type ImageBubbleProps = {
  item: Item
  image: SharedImage
}

export function ImageBubble({ item, image }: ImageBubbleProps) {
  const [viewing, setViewing] = useState(false)
  const url = imageUrl(image)
  const name = image.name || 'image'

  return (
    <Bubble mine={item.mine} className="overflow-hidden ring-hairline">
      <button
        type="button"
        onClick={() => setViewing(true)}
        className="block w-full cursor-pointer"
      >
        {/* A fixed height keeps the feed from jumping as images load. */}
        <img
          src={url}
          alt={name}
          className="block h-56 w-auto min-w-32 max-w-full object-cover"
        />
      </button>
      <BubbleFooter sentAt={item.sentAt}>
        <a
          href={url}
          download={name}
          className="inline-flex min-h-6 items-center font-medium text-accent pointer-coarse:min-h-11"
        >
          Save
        </a>
      </BubbleFooter>
      {viewing && (
        <ImageViewer
          images={[image]}
          index={0}
          onIndexChange={() => {}}
          onClose={() => setViewing(false)}
        />
      )}
    </Bubble>
  )
}
