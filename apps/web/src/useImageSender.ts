import { useState } from 'react'
import { sendImage } from './sendImage'

/** Sends images one after another, so they arrive in the order chosen. */
export function useImageSender(onSent: () => void) {
  const [pending, setPending] = useState(0)
  const [error, setError] = useState('')

  async function send(files: File[]) {
    setError('')
    setPending((count) => count + files.length)
    // Marks these as sent together. It only has to differ between sends.
    const group = `${Date.now()}-${Math.random()}`

    for (const file of files) {
      try {
        await sendImage(file, group)
        onSent()
      } catch (failure) {
        // A TypeError means the request never reached the host. Anything else
        // carries the host's own explanation.
        const reason =
          failure instanceof TypeError
            ? 'Check your connection and try again.'
            : (failure as Error).message
        setError(`Could not send ${file.name}. ${reason}`)
      } finally {
        setPending((count) => count - 1)
      }
    }
  }

  return { send, pending, error }
}
