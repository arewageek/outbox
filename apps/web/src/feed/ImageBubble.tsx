import { useState } from 'react'
import { Bubble, BubbleFooter } from './Bubble'
import { ImageViewer } from './ImageViewer'
import { SaveLink } from './SaveLink'
import { fileUrl, type SharedFile } from './sharedFile'
import type { Item } from './useFeed'

type ImageBubbleProps = {
  item: Item
  image: SharedFile
}

export function ImageBubble({ item, image }: ImageBubbleProps) {
  const [viewing, setViewing] = useState(false)

  return (
    <Bubble mine={item.mine} className="overflow-hidden ring-hairline">
      <button
        type="button"
        onClick={() => setViewing(true)}
        className="block w-full cursor-pointer"
      >
        {/* A fixed height keeps the feed from jumping as images load. */}
        <img
          src={fileUrl(image)}
          alt={image.name}
          className="block h-56 w-auto min-w-32 max-w-full object-cover"
        />
      </button>
      <BubbleFooter sentAt={item.sentAt}>
        <SaveLink file={image} />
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
