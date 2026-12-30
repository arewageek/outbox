import { type ReactNode, useState } from 'react'
import { AddDevice } from './AddDevice'
import { ForgetDevice } from './ForgetDevice'
import { ChevronIcon } from './Icons'

const menuId = 'device-menu'

type DeviceMenuProps = {
  session: string
  remembered: boolean
  onForgotten: () => void
  children: ReactNode // what to tap to open the menu
}

export function DeviceMenu({
  session,
  remembered,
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
        {open && <AddDevice />}
        {remembered && (
          <div className="mt-2 border-t border-hairline pt-2">
            <ForgetDevice session={session} onForgotten={onForgotten} />
          </div>
        )}
      </div>
    </>
  )
}
