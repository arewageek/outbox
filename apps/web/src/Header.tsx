import type { ReactNode } from 'react'
import { OutboxMark } from './Icons'

export function Header({ children }: { children: ReactNode }) {
  return (
    <header className="sticky top-0 z-10 border-b border-hairline bg-canvas pt-[env(safe-area-inset-top,0px)]">
      <div className="mx-auto flex h-12 max-w-[40rem] items-center justify-between gap-3 px-3.5 sm:px-4">
        <div className="flex items-center gap-2">
          <OutboxMark className="h-[19px] w-[19px] shrink-0 text-ink" />
          <h1 className="m-0 text-[15px] font-semibold tracking-[-0.02em] text-ink">
            Outbox
          </h1>
        </div>
        {children}
      </div>
    </header>
  )
}
