import {
  type CompositionEvent,
  type FormEvent,
  type KeyboardEvent,
  useId,
  useRef,
  useState,
} from 'react'
import { SendIcon } from './Icons'
import { sendMessage } from './sendMessage'

type ComposerProps = {
  connected: boolean
  reconnecting: boolean
  onSent: () => void
}

export function Composer({ connected, reconnecting, onSent }: ComposerProps) {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  const lastCompositionEnd = useRef<number | null>(null)
  const inputId = useId()

  const canSend = connected && text.trim() !== '' && !sending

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
    <form className="composer" onSubmit={send}>
      {failed && (
        <p className="composer-notice is-error" role="alert">
          Not sent. Check your connection and try again.
        </p>
      )}
      {!failed && !connected && (
        <p className="composer-notice" role="status">
          {reconnecting
            ? 'Reconnecting… you can keep typing.'
            : 'Connecting to host…'}
        </p>
      )}

      <div className="composer-box">
        <label htmlFor={inputId} className="sr-only">
          Message
        </label>
        <textarea
          id={inputId}
          className="composer-input"
          placeholder="Type or paste text…"
          rows={2}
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
          className="send-btn"
          disabled={!canSend}
          aria-busy={sending}
          aria-label={sending ? 'Sending' : 'Send'}
        >
          <SendIcon />
        </button>
      </div>

      <p className="composer-hint">Enter to send · Shift+Enter for new line</p>
    </form>
  )
}
