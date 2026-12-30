import { FileBubble } from './FileBubble'
import { ImageBubble } from './ImageBubble'
import { ImageGroup } from './ImageGroup'
import { TextBubble } from './TextBubble'
import type { Item } from './useFeed'
import { VideoBubble } from './VideoBubble'

/** Picks the bubble for one entry made by groupItems. */
export function FeedEntry({ items }: { items: Item[] }) {
  const [item] = items
  if (items.length > 1) return <ImageGroup items={items} />

  const { file } = item
  switch (file?.kind) {
    case undefined:
      return <TextBubble item={item} />
    case 'image':
      return <ImageBubble item={item} image={file} />
    case 'video':
      return <VideoBubble item={item} file={file} />
    case 'other':
      return <FileBubble item={item} file={file} />
  }
}
