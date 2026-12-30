import { FileIcon } from '../Icons'
import { Bubble, BubbleFooter } from './Bubble'
import { formatSize } from './formatSize'
import { SaveLink } from './SaveLink'
import type { SharedFile } from './sharedFile'
import type { Item } from './useFeed'

type FileBubbleProps = {
  item: Item
  file: SharedFile
}

export function FileBubble({ item, file }: FileBubbleProps) {
  return (
    <Bubble mine={item.mine} className="min-w-48 ring-hairline">
      <div className="flex items-center gap-2.5 px-3 pt-2.5 pb-1">
        <FileIcon className="shrink-0 text-muted" />
        <div className="min-w-0">
          <p className="m-0 text-[0.9375rem] leading-[1.35] text-ink [overflow-wrap:anywhere]">
            {file.name}
          </p>
          <p className="m-0 text-xs text-muted">{formatSize(file.size)}</p>
        </div>
      </div>
      <BubbleFooter sentAt={item.sentAt}>
        <SaveLink file={file} />
      </BubbleFooter>
    </Bubble>
  )
}
