import type { ComponentProps, ReactNode } from 'react'
import { formatTime } from './formatTime'

type BubbleProps = ComponentProps<'article'> & {
  mine: boolean
  action?: ReactNode // shown beside the bubble
}

/** One entry in the feed: mine on the right, everyone else's on the left. */
export function Bubble({ mine, action, className, ...content }: BubbleProps) {
  const row = mine ? 'flex-row-reverse' : ''
  const shape = mine ? 'rounded-br-[4px] bg-own' : 'rounded-bl-[4px] bg-surface'

  return (
    <li
      className={`group flex min-w-0 animate-message-in items-end gap-1.5 ${row}`}
    >
      <article
        className={`max-w-[88%] rounded-[15px] ring-1 sm:max-w-[82%] ${shape} ${className}`}
        {...content}
      />
      {action}
    </li>
  )
}

type BubbleFooterProps = {
  sentAt: string
  children: ReactNode
}

export function BubbleFooter({ sentAt, children }: BubbleFooterProps) {
  return (
    <footer className="flex items-center justify-between gap-3 px-3 py-1 text-[11px] leading-4">
      {children}
      <time dateTime={sentAt} className="text-subtle tabular-nums">
        {formatTime(sentAt)}
      </time>
    </footer>
  )
}
