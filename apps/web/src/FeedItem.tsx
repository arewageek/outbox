import { type MouseEvent, useEffect, useRef, useState } from 'react'
import { copyText } from './copyText'
import { formatTime } from './formatTime'
import { CheckIcon, CopyIcon } from './Icons'
import { isSingleUrl, parseText } from './parseText'
import type { Item } from './useFeed'

type CopyState = 'idle' | 'copied' | 'failed'

const maxPreviewChars = 800
const maxPreviewLines = 12
const copiedResetMs = 1600

export function FeedItem({ item }: { item: Item }) {
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const [expanded, setExpanded] = useState(false)
  const resetTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    return () => window.clearTimeout(resetTimer.current)
  }, [])

  const parts = parseText(item.text)
  const onlyUrl = isSingleUrl(item.text)
  const timestamp = formatTime(item.sentAt)
  const lineCount = item.text.split('\n').length
  const isLong =
    !onlyUrl &&
    (item.text.length > maxPreviewChars || lineCount > maxPreviewLines)
  const isCollapsed = isLong && !expanded
  const isCopied = copyState === 'copied'

  async function handleCopy() {
    const copied = await copyText(item.text)
    setCopyState(copied ? 'copied' : 'failed')
    window.clearTimeout(resetTimer.current)
    if (copied) {
      resetTimer.current = window.setTimeout(() => {
        setCopyState('idle')
      }, copiedResetMs)
    }
  }

  // Tap anywhere on non-link bubble text to copy without blocking selection.
  function handleBubbleClick(event: MouseEvent<HTMLElement>) {
    const target = event.target as HTMLElement
    if (target.closest('a, button')) return
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed) return
    handleCopy()
  }

  const expandLabel =
    lineCount > maxPreviewLines
      ? `Show all ${lineCount} lines`
      : 'Show full message'

  const statusSlot = (
    <span className="ml-auto inline-grid shrink-0 select-none items-center justify-items-end text-[11px] leading-4 tabular-nums">
      <time
        dateTime={item.sentAt}
        className={[
          'col-start-1 row-start-1 text-subtle transition-opacity duration-150',
          isCopied ? 'opacity-0' : 'opacity-100',
        ].join(' ')}
      >
        {timestamp}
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

  return (
    // Reversing the row puts my bubble on the right, with Copy to its left.
    <li
      className={`group flex min-w-0 items-end gap-1.5 animate-message-in ${item.mine ? 'flex-row-reverse' : ''}`}
    >
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: keyboard copy is provided by the adjacent Copy button */}
      <article
        data-copied={isCopied}
        onClick={handleBubbleClick}
        className={[
          'min-w-0 w-fit max-w-[88%] sm:max-w-[82%] rounded-[15px] px-3 py-1.5 cursor-pointer',
          item.mine ? 'rounded-br-[4px] bg-own' : 'rounded-bl-[4px] bg-surface',
          'ring-1 ring-inset shadow-[0_1px_1.5px_rgb(0_0_0/0.03)] dark:shadow-none',
          'transition-[box-shadow,background-color] duration-150',
          isCopied
            ? 'ring-ok-ring bg-ok-soft/40'
            : 'ring-hairline hover:ring-hairline-strong',
        ].join(' ')}
      >
        {isLong ? (
          <>
            <div
              className={isCollapsed ? 'relative max-h-56 overflow-hidden' : ''}
            >
              <p className="m-0 text-[0.9375rem] leading-[1.45] text-ink whitespace-pre-wrap break-words [text-wrap:pretty] select-text">
                {parts.map((part) =>
                  part.kind === 'link' ? (
                    <a
                      key={part.start}
                      href={part.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent underline decoration-accent/35 underline-offset-[2.5px] transition-colors hover:decoration-accent [overflow-wrap:anywhere]"
                    >
                      {part.value}
                    </a>
                  ) : (
                    <span key={part.start}>{part.value}</span>
                  ),
                )}
              </p>
              {isCollapsed && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t to-transparent ${item.mine ? 'from-own via-own/85' : 'from-surface via-surface/85'}`}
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
              {statusSlot}
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-end justify-between gap-x-2.5 gap-y-0.5">
            <p className="m-0 min-w-0 text-[0.9375rem] leading-[1.45] text-ink whitespace-pre-wrap break-words [text-wrap:pretty] select-text">
              {parts.map((part) =>
                part.kind === 'link' ? (
                  <a
                    key={part.start}
                    href={part.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent underline decoration-accent/35 underline-offset-[2.5px] transition-colors hover:decoration-accent [overflow-wrap:anywhere]"
                  >
                    {part.value}
                  </a>
                ) : (
                  <span key={part.start}>{part.value}</span>
                ),
              )}
            </p>
            {statusSlot}
          </div>
        )}

        {copyState === 'failed' && (
          <p className="mt-1 mb-0 text-[11px] text-danger" role="status">
            Could not copy — select text instead
          </p>
        )}
      </article>

      <button
        type="button"
        onClick={handleCopy}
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
    </li>
  )
}
