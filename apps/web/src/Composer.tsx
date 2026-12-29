import {
  type CompositionEvent,
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { AttachButton } from './AttachButton'
import { SendIcon } from './Icons'
import { sendMessage } from './sendMessage'
import { useImageSender } from './useImageSender'
import { usePasteAndDrop } from './usePasteAndDrop'

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'INPUT' ||
    target.tagName === 'SELECT'
  )
}

type ComposerProps = {
  connected: boolean
  reconnecting: boolean
  onSent: () => void
}

export function Composer({ connected, reconnecting, onSent }: ComposerProps) {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const lastCompositionEnd = useRef<number | null>(null)
  const inputId = useId()
  const images = useImageSender(onSent)
  usePasteAndDrop(images.send)

  const canSend = connected && text.trim() !== '' && !sending

  // Focus the composer as soon as the user starts typing or pasting anywhere on
  // the page, without interfering with shortcuts, Space scrolling, or buttons.
  useEffect(() => {
    function focusOnType(event: globalThis.KeyboardEvent) {
      const input = textareaRef.current
      if (!input || input.readOnly || event.defaultPrevented) return
      if (document.activeElement === input || isEditable(event.target)) return

      const isPaste =
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        event.key.toLowerCase() === 'v'
      const isTyping =
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        ((event.key.length === 1 && event.key !== ' ') ||
          event.key === 'Process')

      if (!isPaste && !isTyping) return

      input.focus({ preventScroll: true })
    }

    window.addEventListener('keydown', focusOnType)
    return () => window.removeEventListener('keydown', focusOnType)
  }, [])

  async function send(event?: FormEvent) {
    event?.preventDefault()
    if (!canSend) return

    setSending(true)
    setFailed(false)
    try {
      await sendMessage(text)
      setText('')
      onSent()
    } catch {
      setFailed(true) // the text stays, so it can be sent again
    } finally {
      setSending(false)
    }
  }

  function handleCompositionEnd(event: CompositionEvent<HTMLTextAreaElement>) {
    lastCompositionEnd.current = event.timeStamp
  }

  // With a keyboard, Enter sends and Shift+Enter adds a line. On touch
  // screens Enter adds a line, because there is a Send button.
  function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    const hasFinePointer = window.matchMedia('(pointer: fine)').matches
    if (!hasFinePointer || event.key !== 'Enter' || event.shiftKey) return

    event.preventDefault()

    // Guard against IME confirmation Enter, including Safari's event order.
    if (
      event.nativeEvent.isComposing ||
      (lastCompositionEnd.current !== null &&
        Math.abs(event.timeStamp - lastCompositionEnd.current) < 50)
    ) {
      return
    }

    event.currentTarget.form?.requestSubmit()
  }

  return (
    <form className="flex flex-col gap-1.5" onSubmit={send}>
      {failed && (
        <p
          className="m-0 rounded-xl bg-danger-soft px-3 py-1.5 text-xs font-medium text-danger ring-1 ring-inset ring-danger-ring"
          role="alert"
        >
          Not sent. Check your connection and try again.
        </p>
      )}
      {images.error && (
        <p
          className="m-0 rounded-xl bg-danger-soft px-3 py-1.5 text-xs font-medium text-danger ring-1 ring-inset ring-danger-ring"
          role="alert"
        >
          {images.error}
        </p>
      )}
      {images.pending > 0 && (
        <p className="m-0 px-3 text-xs font-medium text-muted" role="status">
          {images.pending === 1
            ? 'Sending image…'
            : `Sending ${images.pending} images…`}
        </p>
      )}
      {!failed && !connected && (
        <p
          className="m-0 rounded-xl bg-warn-soft px-3 py-1.5 text-xs font-medium text-warn ring-1 ring-inset ring-warn-ring"
          role="status"
        >
          {reconnecting
            ? 'Reconnecting… you can keep typing.'
            : 'Connecting to host…'}
        </p>
      )}

      <div className="flex items-end gap-1.5 rounded-[22px] bg-surface py-1.5 pr-1.5 pl-1.5 ring-1 ring-hairline-strong shadow-[0_2px_12px_rgb(0_0_0/0.05)] dark:shadow-[0_4px_16px_rgb(0_0_0/0.4)] transition-[box-shadow] duration-150 focus-within:ring-2 focus-within:ring-accent/65">
        <AttachButton disabled={!connected} onFiles={images.send} />
        <label htmlFor={inputId} className="sr-only">
          Message
        </label>
        <textarea
          ref={textareaRef}
          id={inputId}
          className="composer-field min-w-0 flex-1 resize-none overflow-y-auto border-0 bg-transparent py-1.5 pointer-coarse:py-2 text-base leading-[1.375] text-ink placeholder:text-subtle focus:outline-none"
          placeholder="Message"
          rows={1}
          enterKeyHint="enter"
          value={text}
          readOnly={sending}
          onChange={(event) => {
            setText(event.target.value)
            if (failed && event.target.value === '') setFailed(false)
          }}
          onCompositionEnd={handleCompositionEnd}
          onKeyDown={sendOnEnter}
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-busy={sending}
          aria-label={sending ? 'Sending' : 'Send'}
          className="flex h-[34px] w-[34px] pointer-coarse:h-[38px] pointer-coarse:w-[38px] shrink-0 items-center justify-center rounded-full bg-ink text-ink-fg transition-[background-color,opacity,transform] duration-150 disabled:cursor-not-allowed disabled:opacity-25 hover:not-disabled:bg-ink-hover active:not-disabled:scale-92 cursor-pointer"
        >
          <SendIcon className={sending ? 'animate-dot-pulse' : undefined} />
        </button>
      </div>
    </form>
  )
}
