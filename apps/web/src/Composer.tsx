import { type FormEvent, type KeyboardEvent, useState } from 'react'
import { sendMessage } from './sendMessage'

export function Composer() {
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  const canSend = text.trim() !== '' && !sending

  async function send(event?: FormEvent) {
    event?.preventDefault()
    if (!canSend) return

    setSending(true)
    setFailed(false)
    try {
      await sendMessage(text)
      setText('')
    } catch {
      setFailed(true) // the text stays, so it can be sent again
    } finally {
      setSending(false)
    }
  }

  // With a keyboard, Enter sends and Shift+Enter adds a line. On touch
  // screens Enter adds a line, because there is a Send button.
  function sendOnEnter(event: KeyboardEvent) {
    const hasKeyboard = window.matchMedia('(pointer: fine)').matches
    if (hasKeyboard && event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      send()
    }
  }

  return (
    <form className="composer" onSubmit={send}>
      {failed && <p role="alert">Not sent. Check the connection and retry.</p>}
      <textarea
        aria-label="Message"
        placeholder="Type or paste something"
        rows={2}
        value={text}
        readOnly={sending}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={sendOnEnter}
      />
      <button type="submit" disabled={!canSend}>
        Send
      </button>
    </form>
  )
}
