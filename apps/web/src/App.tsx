import { useCallback, useEffect, useRef, useState } from 'react'
import { Composer } from './Composer'
import { FeedItem } from './FeedItem'
import { groupItems } from './groupItems'
import { ArrowDownIcon, OutboxMark } from './Icons'
import { ImageBubble } from './ImageBubble'
import { ImageGroup } from './ImageGroup'
import { type Status, useFeed } from './useFeed'

const statusStyles: Record<
  Status,
  { label: string; color: string; pulse?: boolean }
> = {
  connecting: {
    label: 'Connecting…',
    color: 'text-warn',
    pulse: true,
  },
  connected: {
    label: 'Connected',
    color: 'text-ok',
  },
  reconnecting: {
    label: 'Reconnecting…',
    color: 'text-warn',
    pulse: true,
  },
  expired: {
    label: 'Session ended',
    color: 'text-danger',
  },
}

function isNearBottom(): boolean {
  const distance =
    document.documentElement.scrollHeight - window.scrollY - window.innerHeight
  return distance < 120
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function App() {
  const { items, status } = useFeed()
  const [unseenCount, setUnseenCount] = useState(0)
  const bottomRef = useRef<HTMLDivElement>(null)
  const nearBottomRef = useRef(true)
  const previousCountRef = useRef(0)
  const forceScrollRef = useRef(false)

  const scrollToBottom = useCallback((behavior: ScrollBehavior) => {
    const resolved = prefersReducedMotion() ? 'instant' : behavior
    bottomRef.current?.scrollIntoView({ behavior: resolved, block: 'end' })
    setUnseenCount(0)
  }, [])

  useEffect(() => {
    function handleScroll() {
      const near = isNearBottom()
      nearBottomRef.current = near
      if (near) setUnseenCount(0)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const added = items.length - previousCountRef.current
    if (added <= 0) return

    const wasEmpty = previousCountRef.current === 0
    previousCountRef.current = items.length

    if (wasEmpty) {
      scrollToBottom('instant')
      return
    }

    if (forceScrollRef.current || nearBottomRef.current) {
      forceScrollRef.current = false
      scrollToBottom('smooth')
      return
    }

    setUnseenCount((count) => count + added)
  }, [items.length, scrollToBottom])

  const handleSent = useCallback(() => {
    forceScrollRef.current = true
    scrollToBottom('smooth')
  }, [scrollToBottom])

  const currentStatus = statusStyles[status]

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <header className="sticky top-0 z-10 border-b border-hairline bg-canvas pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-12 max-w-[40rem] items-center justify-between gap-3 px-3.5 sm:px-4">
          <div className="flex items-center gap-2">
            <OutboxMark className="h-[19px] w-[19px] shrink-0 text-ink" />
            <h1 className="m-0 text-[15px] font-semibold tracking-[-0.02em] text-ink">
              Outbox
            </h1>
          </div>

          <p
            data-status={status}
            role="status"
            className="m-0 inline-flex items-center gap-1.5 text-xs font-medium text-muted"
          >
            <span
              aria-hidden="true"
              className={[
                'h-1.5 w-1.5 shrink-0 rounded-full bg-current',
                currentStatus.color,
                currentStatus.pulse ? 'animate-dot-pulse' : '',
              ].join(' ')}
            />
            <span className={status === 'expired' ? 'text-danger' : ''}>
              {currentStatus.label}
            </span>
          </p>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[40rem] flex-1 flex-col px-3.5 pt-3 pb-2 sm:px-4">
        {items.length === 0 ? (
          <section
            className="flex flex-1 items-center justify-center py-8"
            aria-label="Feed status"
          >
            {status === 'expired' ? (
              <p className="m-0 max-w-xs text-center text-sm text-danger [text-wrap:pretty]">
                Not joined. Scan the QR code on the host computer.
              </p>
            ) : (
              <div className="max-w-xs text-center">
                <p className="m-0 text-sm font-medium text-muted">
                  Nothing shared yet
                </p>
                <p className="mt-1 mb-0 text-xs leading-relaxed text-subtle [text-wrap:pretty]">
                  Type, paste or drop text and images. Tap a message to copy —
                  everything clears when the host stops.
                </p>
              </div>
            )}
          </section>
        ) : (
          <ol
            className="mt-auto m-0 flex list-none flex-col gap-1.5 p-0"
            aria-label="Shared messages"
          >
            {groupItems(items).map((entry) => {
              const [first] = entry
              if (entry.length > 1) {
                return <ImageGroup key={first.id} items={entry} />
              }
              return first.image ? (
                <ImageBubble key={first.id} item={first} image={first.image} />
              ) : (
                <FeedItem key={first.id} item={first} />
              )
            })}
          </ol>
        )}
        <div ref={bottomRef} className="h-px" aria-hidden="true" />
      </main>

      <div className="pointer-events-none sticky bottom-0 z-10 bg-gradient-to-t from-canvas from-75% via-canvas/95 to-transparent pt-3 pb-[max(0.625rem,env(safe-area-inset-bottom,0px))]">
        <div className="pointer-events-auto relative mx-auto max-w-[40rem] px-3.5 sm:px-4">
          {unseenCount > 0 && (
            <button
              type="button"
              onClick={() => scrollToBottom('smooth')}
              className="absolute bottom-[calc(100%+0.5rem)] left-1/2 inline-flex min-h-8 pointer-coarse:min-h-10 -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-3 py-1 text-xs font-medium text-ink-fg shadow-[0_6px_18px_rgb(0_0_0/0.16)] dark:shadow-[0_6px_20px_rgb(0_0_0/0.5)] transition-[background-color,transform] duration-150 hover:bg-ink-hover active:scale-95 cursor-pointer"
            >
              <ArrowDownIcon />
              <span>
                {unseenCount === 1
                  ? 'New message'
                  : `${unseenCount} new messages`}
              </span>
            </button>
          )}

          {status === 'expired' ? (
            items.length > 0 && (
              <p
                role="status"
                className="m-0 rounded-2xl bg-surface px-3.5 py-2.5 text-center text-xs font-medium text-danger ring-1 ring-inset ring-danger-ring"
              >
                Session ended. Scan the new QR code on the host to rejoin.
              </p>
            )
          ) : (
            <Composer
              connected={status === 'connected'}
              reconnecting={status === 'reconnecting'}
              onSent={handleSent}
            />
          )}
        </div>
      </div>
    </div>
  )
}
