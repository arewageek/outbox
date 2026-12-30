import { type SyntheticEvent, useState } from 'react'
import { Bubble, BubbleFooter } from './Bubble'
import { SaveLink } from './SaveLink'
import { fileUrl, type SharedFile } from './sharedFile'
import type { Item } from './useFeed'

type VideoBubbleProps = {
  item: Item
  file: SharedFile
}

export function VideoBubble({ item, file }: VideoBubbleProps) {
  const [canPlay, setCanPlay] = useState(true)

  // A browser may play only the sound of a format it does not fully support.
  function checkPicture(event: SyntheticEvent<HTMLVideoElement>) {
    if (event.currentTarget.videoWidth === 0) setCanPlay(false)
  }

  return (
    <Bubble mine={item.mine} className="overflow-hidden ring-hairline">
      {canPlay ? (
        // biome-ignore lint/a11y/useMediaCaption: shared videos come without captions
        <video
          src={fileUrl(file)}
          aria-label={file.name}
          controls
          playsInline
          preload="metadata"
          onLoadedMetadata={checkPicture}
          onError={() => setCanPlay(false)}
          className="block h-56 w-auto min-w-48 max-w-full bg-black"
        />
      ) : (
        <p className="m-0 px-3 pt-2.5 pb-1 text-sm text-ink [overflow-wrap:anywhere]">
          This browser cannot play {file.name}. Save it to watch it.
        </p>
      )}
      <BubbleFooter sentAt={item.sentAt}>
        <SaveLink file={file} />
      </BubbleFooter>
    </Bubble>
  )
}
