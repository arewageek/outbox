import { useCallback, useEffect, useRef, useState } from 'react'

const nearBottomPx = 120

/**
 * Keeps the newest item in view, unless the user has scrolled up to read. Then
 * it counts what they have not seen.
 */
export function useFeedScroll(itemCount: number, session: string) {
  const [unseenCount, setUnseenCount] = useState(0)
  const bottomRef = useRef<HTMLDivElement>(null)
  const nearBottomRef = useRef(true)
  const previousCountRef = useRef(0)
  const previousSessionRef = useRef(session)
  const justSentRef = useRef(false)

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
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
    if (session !== previousSessionRef.current) {
      previousSessionRef.current = session
      previousCountRef.current = 0
      setUnseenCount(0)
    }

    const added = itemCount - previousCountRef.current
    if (added <= 0) return

    const wasEmpty = previousCountRef.current === 0
    previousCountRef.current = itemCount

    if (wasEmpty) {
      scrollToBottom('instant')
      return
    }

    if (justSentRef.current || nearBottomRef.current) {
      justSentRef.current = false
      scrollToBottom()
      return
    }

    setUnseenCount((count) => count + added)
  }, [itemCount, session, scrollToBottom])

  function scrollToSent() {
    justSentRef.current = true
    scrollToBottom()
  }

  return { bottomRef, unseenCount, scrollToBottom, scrollToSent }
}

function isNearBottom(): boolean {
  const distance =
    document.documentElement.scrollHeight - window.scrollY - window.innerHeight
  return distance < nearBottomPx
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
