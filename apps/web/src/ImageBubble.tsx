import { formatTime } from './formatTime'
import type { Item, SharedImage } from './useFeed'

type ImageBubbleProps = {
  item: Item
  image: SharedImage
}

export function ImageBubble({ item, image }: ImageBubbleProps) {
  const url = `/api/images/${image.id}`
  const name = image.name || 'image'

  return (
    <li
      className={`flex min-w-0 animate-message-in ${item.mine ? 'justify-end' : ''}`}
    >
      <figure
        className={`m-0 max-w-[88%] overflow-hidden rounded-[15px] ring-1 ring-hairline sm:max-w-[82%] ${item.mine ? 'rounded-br-[4px] bg-own' : 'rounded-bl-[4px] bg-surface'}`}
      >
        <a href={url} target="_blank" rel="noopener noreferrer">
          {/* A fixed height keeps the feed from jumping as images load. */}
          <img
            src={url}
            alt={name}
            className="block h-56 w-auto min-w-32 max-w-full object-cover"
          />
        </a>
        <figcaption className="flex items-center justify-between gap-3 px-3 py-1 text-[11px] leading-4">
          <a
            href={url}
            download={name}
            className="inline-flex min-h-6 items-center font-medium text-accent pointer-coarse:min-h-11"
          >
            Save
          </a>
          <time dateTime={item.sentAt} className="text-subtle tabular-nums">
            {formatTime(item.sentAt)}
          </time>
        </figcaption>
      </figure>
    </li>
  )
}
