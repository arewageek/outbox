import { type ReactNode, useState } from 'react'
import { ChevronIcon } from './Icons'
import { declinePrompt } from './promptDeclined'
import { forgetDevice } from './rememberDevice'

const menuId = 'device-menu'

type DeviceMenuProps = {
  session: string
  onForgotten: () => void
  children: ReactNode // what to tap to open the menu
}

export function DeviceMenu({
  session,
  onForgotten,
  children,
}: DeviceMenuProps) {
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
    <>
      <button
        type="button"
        popoverTarget={menuId}
        className="inline-flex min-h-8 cursor-pointer items-center gap-1 text-muted pointer-coarse:min-h-11"
      >
        {children}
        <ChevronIcon width="12" height="12" className="-rotate-90" />
      </button>
      <div
        id={menuId}
        popover="auto"
        className="fixed top-[calc(3.25rem+env(safe-area-inset-top,0px))] right-[max(0.875rem,calc(50vw-19rem))] left-auto m-0 max-w-64 rounded-2xl border-0 bg-surface px-3.5 py-2 text-xs text-ink shadow-[0_6px_18px_rgb(0_0_0/0.16)] ring-1 ring-hairline-strong"
      >
        <p className="m-0 text-muted">
          This device joins without scanning. If you forget it, it can stay
          until Outbox stops.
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
      </div>
    </>
  )
}
