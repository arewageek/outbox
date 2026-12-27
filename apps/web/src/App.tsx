import { useCallback, useEffect, useRef, useState } from 'react'
import { Composer } from './Composer'
import { FeedItem } from './FeedItem'
import { ArrowDownIcon, InboxIcon } from './Icons'
import { type Status, useFeed } from './useFeed'

const statusLabels: Record<Status, string> = {
  connecting: 'Connecting…',
  connected: 'Connected',
  reconnecting: 'Reconnecting…',
  expired: 'Session ended',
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

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <h1 className="brand">Outbox</h1>
          <p className="status-pill" data-status={status} role="status">
            <span className="status-dot" aria-hidden="true" />
            <span>{statusLabels[status]}</span>
          </p>
        </div>
      </header>

      <main className="feed-shell">
        {items.length === 0 ? (
          <section className="empty-state" aria-label="Feed status">
            {status === 'expired' ? (
              <div className="empty-card is-expired">
                <h2>Not joined</h2>
                <p>
                  Scan the QR code on the host computer to join this session.
                </p>
              </div>
            ) : (
              <div className="empty-card">
                <span className="empty-icon">
                  <InboxIcon />
                </span>
                <h2>Ready to share</h2>
                <p>
                  Type or paste text below. Everything appears live on connected
                  devices and disappears when the host stops.
                </p>
              </div>
            )}
          </section>
        ) : (
          <ol className="feed" aria-label="Shared messages">
            {items.map((item) => (
              <FeedItem key={item.id} item={item} />
            ))}
          </ol>
        )}
        <div ref={bottomRef} className="feed-end" aria-hidden="true" />
      </main>

      <div className="dock">
        <div className="dock-inner">
          {unseenCount > 0 && (
            <button
              type="button"
              className="jump-btn"
              onClick={() => scrollToBottom('smooth')}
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
              <p className="expired-banner" role="status">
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
