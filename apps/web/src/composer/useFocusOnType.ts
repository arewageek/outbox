import { type RefObject, useEffect } from 'react'

/** Focuses the text box when the user types or pastes anywhere on the page. */
export function useFocusOnType(
  inputRef: RefObject<HTMLTextAreaElement | null>,
) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const input = inputRef.current
      if (!input || input.readOnly || event.defaultPrevented) return
      if (document.activeElement === input || isEditable(event.target)) return
      if (!isPaste(event) && !isTyping(event)) return

      input.focus({ preventScroll: true })
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [inputRef])
}

function isPaste(event: KeyboardEvent): boolean {
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.altKey &&
    event.key.toLowerCase() === 'v'
  )
}

function isTyping(event: KeyboardEvent): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false
  const isCharacter = event.key.length === 1 && event.key !== ' ' // Space scrolls
  const isComposing = event.key === 'Process'
  return isCharacter || isComposing
}

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'INPUT' ||
    target.tagName === 'SELECT'
  )
}
