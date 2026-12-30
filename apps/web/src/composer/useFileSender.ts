import { useRef, useState } from 'react'
import { sendFile } from './sendFile'

type QueuedFile = {
  file: File
  group: string
}

export type Upload = {
  name: string
  progress: number // from 0 to 1
  waiting: number // files still to be sent after this one
  cancel: () => void
}

/** Sends files one after another, so they arrive in the order chosen. */
export function useFileSender(onSent: () => void) {
  const queue = useRef<QueuedFile[]>([])
  const isSending = useRef(false)
  const [upload, setUpload] = useState<Upload | null>(null)
  const [error, setError] = useState('')

  async function send(files: File[]) {
    setError('')
    // Marks these as sent together. It only has to differ between sends.
    const group = `${Date.now()}-${Math.random()}`
    queue.current.push(...files.map((file) => ({ file, group })))
    if (!isSending.current) await sendQueue()
  }

  async function sendQueue() {
    isSending.current = true
    for (
      let next = queue.current.shift();
      next !== undefined;
      next = queue.current.shift()
    ) {
      await sendNext(next)
    }
    isSending.current = false
    setUpload(null)
  }

  async function sendNext({ file, group }: QueuedFile) {
    const controller = new AbortController()
    const { signal } = controller

    function showProgress(progress: number) {
      setUpload({
        name: file.name,
        progress,
        waiting: queue.current.length,
        cancel: () => controller.abort(),
      })
    }

    showProgress(0)
    try {
      await sendFile(file, { group, signal, onProgress: showProgress })
      onSent()
    } catch (failure) {
      if (signal.aborted) return
      setError(`Could not send ${file.name}. ${(failure as Error).message}`)
    }
  }

  return { send, upload, error }
}
