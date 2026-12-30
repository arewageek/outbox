import { type MouseEvent, type ReactNode, useState } from 'react'
import { CheckIcon, CopyIcon } from '../Icons'
import { Bubble } from './Bubble'
import { formatTime } from './formatTime'
import { LinkedText } from './LinkedText'
import { isSingleUrl } from './parseText'
import { useCopy } from './useCopy'
import type { Item } from './useFeed'

const maxPreviewChars = 800
const maxPreviewLines = 12

export function TextBubble({ item }: { item: Item }) {
  const { text, sentAt, mine } = item
  const { copyState, copy } = useCopy(text)
  const isCopied = copyState === 'copied'
  const onlyUrl = isSingleUrl(text)
  const lineCount = text.split('\n').length
  const isLong =
    !onlyUrl && (text.length > maxPreviewChars || lineCount > maxPreviewLines)

  // Tapping the bubble copies, unless the tap was on a link or selected text.
  function handleBubbleClick(event: MouseEvent<HTMLElement>) {
    const target = event.target as HTMLElement
    if (target.closest('a, button')) return
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed) return
    copy()
  }

  const sentTime = <SentTime sentAt={sentAt} isCopied={isCopied} />

  return (
    <Bubble
      mine={mine}
      data-copied={isCopied}
      onClick={handleBubbleClick}
      className={[
        'min-w-0 w-fit px-3 py-1.5 cursor-pointer',
        'ring-inset shadow-[0_1px_1.5px_rgb(0_0_0/0.03)] dark:shadow-none',
        'transition-[box-shadow,background-color] duration-150',
        isCopied
          ? 'ring-ok-ring bg-ok-soft/40'
          : 'ring-hairline hover:ring-hairline-strong',
      ].join(' ')}
      action={
        <CopyButton isCopied={isCopied} onlyUrl={onlyUrl} onCopy={copy} />
      }
    >
      {isLong ? (
        <LongText text={text} lineCount={lineCount} mine={mine}>
          {sentTime}
        </LongText>
      ) : (
        <div className="flex flex-wrap items-end justify-between gap-x-2.5 gap-y-0.5">
          <LinkedText text={text} />
          {sentTime}
        </div>
      )}

      {copyState === 'failed' && (
        <p className="mt-1 mb-0 text-[11px] text-danger" role="status">
          Could not copy — select text instead
        </p>
      )}
    </Bubble>
  )
}

type SentTimeProps = {
  sentAt: string
  isCopied: boolean
}

/** The time, briefly replaced by "Copied" in the same space. */
function SentTime({ sentAt, isCopied }: SentTimeProps) {
  return (
    <span className="ml-auto inline-grid shrink-0 select-none items-center justify-items-end text-[11px] leading-4 tabular-nums">
      <time
        dateTime={sentAt}
        className={[
          'col-start-1 row-start-1 text-subtle transition-opacity duration-150',
          isCopied ? 'opacity-0' : 'opacity-100',
        ].join(' ')}
      >
        {formatTime(sentAt)}
      </time>
      <span
        aria-live="polite"
        className={[
          'col-start-1 row-start-1 inline-flex items-center gap-0.5 font-medium text-ok transition-opacity duration-150',
          isCopied ? 'opacity-100' : 'pointer-events-none opacity-0',
        ].join(' ')}
      >
        <CheckIcon width="11" height="11" strokeWidth="2.5" />
        <span>Copied</span>
      </span>
    </span>
  )
}

type LongTextProps = {
  text: string
  lineCount: number
  mine: boolean
  children: ReactNode
}

function LongText({ text, lineCount, mine, children }: LongTextProps) {
  const [expanded, setExpanded] = useState(false)
  const expandLabel =
    lineCount > maxPreviewLines
      ? `Show all ${lineCount} lines`
      : 'Show full message'
  const fade = mine ? 'from-own via-own/85' : 'from-surface via-surface/85'

  return (
    <>
      <div className={expanded ? '' : 'relative max-h-56 overflow-hidden'}>
        <LinkedText text={text} />
        {!expanded && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t to-transparent ${fade}`}
          />
        )}
      </div>

      <div className="mt-1 flex items-center justify-between gap-3">
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
          className="inline-flex min-h-6 pointer-coarse:min-h-10 items-center text-xs font-medium text-accent transition-opacity hover:opacity-80 cursor-pointer"
        >
          {expanded ? 'Show less' : expandLabel}
        </button>
        {children}
      </div>
    </>
  )
}

type CopyButtonProps = {
  isCopied: boolean
  onlyUrl: boolean
  onCopy: () => void
}

/** On touch screens it shows only beside a lone link, which a tap would open. */
function CopyButton({ isCopied, onlyUrl, onCopy }: CopyButtonProps) {
  return (
    <button
      type="button"
      onClick={onCopy}
      aria-label={isCopied ? 'Copied' : 'Copy message'}
      className={[
        'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg cursor-pointer',
        'transition-[opacity,background-color,color,transform] duration-150 hover:bg-surface-subtle active:scale-90',
        isCopied ? 'text-ok' : 'text-subtle hover:text-ink',
        onlyUrl
          ? 'pointer-coarse:h-9 pointer-coarse:w-9 pointer-coarse:opacity-80 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-within:opacity-100 focus-visible:opacity-100'
          : 'pointer-coarse:sr-only focus-visible:not-sr-only opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100',
      ].join(' ')}
    >
      {isCopied ? <CheckIcon /> : <CopyIcon />}
    </button>
  )
}
