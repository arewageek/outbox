import { type MouseEvent, useEffect, useRef, useState } from 'react'
import { copyText } from './copyText'
import { CheckIcon, CopyIcon, ExternalLinkIcon } from './Icons'
import { parseText, singleUrl } from './parseText'
import type { Item } from './useFeed'

type CopyState = 'idle' | 'copied' | 'failed'

const maxPreviewChars = 800
const maxPreviewLines = 12
const copiedResetMs = 2000

const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
})

function formatTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : timeFormat.format(date)
}

export function FeedItem({ item }: { item: Item }) {
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const [expanded, setExpanded] = useState(false)
  const resetTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    return () => window.clearTimeout(resetTimer.current)
  }, [])

  const parts = parseText(item.text)
  const onlyUrl = singleUrl(item.text)
  const timestamp = formatTime(item.sentAt)
  const isLong =
    item.text.length > maxPreviewChars ||
    item.text.split('\n').length > maxPreviewLines
  const isCollapsed = isLong && !expanded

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

  // Let users tap message text to copy while still allowing text selection and links.
  function handleBodyClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement
    if (target.closest('a, button')) return
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed) return
    handleCopy()
  }

  return (
    <li className="feed-entry">
      <article className="message" data-copied={copyState === 'copied'}>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: keyboard and AT users have the explicit Copy button below; wrapping links inside a button would break accessibility */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: keyboard copy is handled by the dedicated Copy button in the card footer */}
        <div
          className={isCollapsed ? 'message-body is-collapsed' : 'message-body'}
          onClick={handleBodyClick}
        >
          <p className="message-text">
            {parts.map((part) =>
              part.kind === 'link' ? (
                <a
                  key={part.start}
                  className="message-link"
                  href={part.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {part.value}
                </a>
              ) : (
                <span key={part.start}>{part.value}</span>
              ),
            )}
          </p>
        </div>

        {isLong && (
          <button
            type="button"
            className="expand-btn"
            aria-expanded={expanded}
            onClick={() => setExpanded((open) => !open)}
          >
            {expanded ? 'Show less' : 'Show more'}
          </button>
        )}

        <footer className="message-footer">
          <div className="message-meta">
            {timestamp && (
              <time className="message-time" dateTime={item.sentAt}>
                {timestamp}
              </time>
            )}
            {copyState === 'failed' && (
              <span className="copy-error" role="status">
                Could not copy — select text instead
              </span>
            )}
          </div>

          <div className="message-actions">
            {onlyUrl && (
              <a
                className="action-btn"
                href={onlyUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLinkIcon />
                <span>Open</span>
              </a>
            )}
            <button
              type="button"
              className={
                copyState === 'copied' ? 'action-btn is-copied' : 'action-btn'
              }
              onClick={handleCopy}
            >
              {copyState === 'copied' ? <CheckIcon /> : <CopyIcon />}
              <span>{copyState === 'copied' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </footer>
      </article>
    </li>
  )
}
