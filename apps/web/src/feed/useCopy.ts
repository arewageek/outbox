import { useEffect, useRef, useState } from 'react'
import { copyText } from './copyText'

type CopyState = 'idle' | 'copied' | 'failed'

const copiedResetMs = 1600

/** Copies text and reports the result, showing "copied" only briefly. */
export function useCopy(text: string) {
  const [copyState, setCopyState] = useState<CopyState>('idle')
  const resetTimer = useRef<number | undefined>(undefined)

  useEffect(() => {
    return () => window.clearTimeout(resetTimer.current)
  }, [])

  async function copy() {
    const copied = await copyText(text)
    setCopyState(copied ? 'copied' : 'failed')
    window.clearTimeout(resetTimer.current)
    if (copied) {
      resetTimer.current = window.setTimeout(() => {
        setCopyState('idle')
      }, copiedResetMs)
    }
  }

  return { copyState, copy }
}
