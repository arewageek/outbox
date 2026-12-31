import { type ReactNode, useState } from 'react'
import { AddDevice } from './AddDevice'
import { ForgetDevice } from './ForgetDevice'
import { ChevronIcon } from './Icons'

const menuId = 'device-menu'

type DeviceMenuProps = {
  session: string
  remembered: boolean
  showAddDevice: boolean // false while the start page shows the QR code
  onForgotten: () => void
  children: ReactNode // what to tap to open the menu
}

export function DeviceMenu({
  session,
  remembered,
  showAddDevice,
  onForgotten,
  children,
}: DeviceMenuProps) {
  const [open, setOpen] = useState(false)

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
        onToggle={(event) => setOpen(event.newState === 'open')}
        className="fixed top-[calc(3.25rem+env(safe-area-inset-top,0px))] right-[max(0.875rem,calc(50vw-19rem))] left-auto m-0 w-64 rounded-2xl border-0 bg-surface px-3.5 py-3 text-xs text-ink shadow-[0_6px_18px_rgb(0_0_0/0.16)] ring-1 ring-hairline-strong"
      >
        {open && showAddDevice && (
          <section className="not-last:mb-2 not-last:border-b not-last:border-hairline not-last:pb-2">
            <h2 className="m-0 mb-2.5 text-center text-sm font-semibold">
              Add a device
            </h2>
            <AddDevice />
          </section>
        )}
        {remembered && (
          <ForgetDevice session={session} onForgotten={onForgotten} />
        )}
      </div>
    </>
  )
}
