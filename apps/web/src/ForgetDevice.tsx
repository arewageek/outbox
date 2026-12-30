import { useState } from 'react'
import { declinePrompt } from './promptDeclined'
import { forgetDevice } from './rememberDevice'

type ForgetDeviceProps = {
  session: string
  onForgotten: () => void
}

/** Lets a remembered device go back to scanning. */
export function ForgetDevice({ session, onForgotten }: ForgetDeviceProps) {
  const [failed, setFailed] = useState(false)

  async function forget() {
    try {
      await forgetDevice()
      declinePrompt(session) // forgetting and being asked at once would be odd
      onForgotten()
    } catch {
      setFailed(true)
    }
  }

  return (
    <section>
      <p className="m-0 text-muted">
        This device joins without scanning. If you forget it, it can stay until
        Outbox stops.
      </p>
      <button
        type="button"
        onClick={forget}
        className="min-h-8 cursor-pointer font-medium text-danger pointer-coarse:min-h-11"
      >
        Forget this device
      </button>
      {failed && (
        <p className="m-0 text-danger" role="alert">
          That did not work. Try again.
        </p>
      )}
    </section>
  )
}
