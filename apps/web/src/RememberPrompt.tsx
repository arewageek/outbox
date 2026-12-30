import { useState } from 'react'
import { rememberDevice } from './rememberDevice'

const declinedKey = 'outbox-remember-declined'
const confirmationMs = 2000

type RememberPromptProps = {
  session: string
  onRemembered: () => void
}

/** Asks once per session whether this device may skip scanning next time. */
export function RememberPrompt({ session, onRemembered }: RememberPromptProps) {
  const [declined, setDeclined] = useState(
    () => localStorage.getItem(declinedKey) === session,
  )
  const [state, setState] = useState<'asking' | 'saving' | 'failed' | 'done'>(
    'asking',
  )

  async function remember() {
    setState('saving')
    try {
      await rememberDevice()
      setState('done')
      setTimeout(onRemembered, confirmationMs)
    } catch {
      setState('failed')
    }
  }

  function decline() {
    localStorage.setItem(declinedKey, session)
    setDeclined(true)
  }

  if (declined) return null

  return (
    <div className="mb-1.5 flex min-h-11 flex-wrap items-center justify-between gap-x-4 rounded-2xl bg-surface px-3.5 py-1 text-xs font-medium ring-1 ring-inset ring-hairline">
      {state === 'done' ? (
        <p className="m-0 text-ok" role="status">
          Remembered. No need to scan next time.
        </p>
      ) : (
        <>
          <p className="m-0 text-ink">
            {state === 'failed'
              ? 'That did not work. Try again?'
              : 'Skip scanning next time?'}
          </p>
          <div className="ml-auto flex gap-4">
            <button
              type="button"
              onClick={decline}
              className="min-h-8 cursor-pointer text-muted pointer-coarse:min-h-11"
            >
              Not now
            </button>
            <button
              type="button"
              onClick={remember}
              disabled={state === 'saving'}
              className="min-h-8 cursor-pointer text-accent disabled:opacity-60 pointer-coarse:min-h-11"
            >
              Remember
            </button>
          </div>
        </>
      )}
    </div>
  )
}
