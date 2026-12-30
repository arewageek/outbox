import {
  type CompositionEvent,
  type FormEvent,
  type KeyboardEvent,
  useId,
  useRef,
  useState,
} from 'react'
import { SendIcon } from '../Icons'
import { AttachButton } from './AttachButton'
import { Notice } from './Notice'
import { sendMessage } from './sendMessage'
import { useFocusOnType } from './useFocusOnType'
import { useImageSender } from './useImageSender'
import { usePasteAndDrop } from './usePasteAndDrop'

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
  useFocusOnType(textareaRef)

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
    <form className="flex flex-col gap-1.5" onSubmit={send}>
      {failed && (
        <Notice tone="danger">
          Not sent. Check your connection and try again.
        </Notice>
      )}
      {images.error && <Notice tone="danger">{images.error}</Notice>}
      {images.pending > 0 && (
        <p className="m-0 px-3 text-xs font-medium text-muted" role="status">
          {images.pending === 1
            ? 'Sending image…'
            : `Sending ${images.pending} images…`}
        </p>
      )}
      {!failed && !connected && (
        <Notice tone="warn">
          {reconnecting
            ? 'Reconnecting… you can keep typing.'
            : 'Connecting to host…'}
        </Notice>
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
