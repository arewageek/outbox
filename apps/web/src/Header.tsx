import type { Status } from './feed/useFeed'
import { OutboxMark } from './Icons'

const statusStyles: Record<
  Status,
  { label: string; color: string; pulse?: boolean }
> = {
  connecting: { label: 'Connecting…', color: 'text-warn', pulse: true },
  connected: { label: 'Connected', color: 'text-ok' },
  reconnecting: { label: 'Reconnecting…', color: 'text-warn', pulse: true },
  expired: { label: 'Session ended', color: 'text-danger' },
}

export function Header({ status }: { status: Status }) {
  const { label, color, pulse } = statusStyles[status]

  return (
    <header className="sticky top-0 z-10 border-b border-hairline bg-canvas pt-[env(safe-area-inset-top,0px)]">
      <div className="mx-auto flex h-12 max-w-[40rem] items-center justify-between gap-3 px-3.5 sm:px-4">
        <div className="flex items-center gap-2">
          <OutboxMark className="h-[19px] w-[19px] shrink-0 text-ink" />
          <h1 className="m-0 text-[15px] font-semibold tracking-[-0.02em] text-ink">
            Outbox
          </h1>
        </div>

        <p
          data-status={status}
          role="status"
          className="m-0 inline-flex items-center gap-1.5 text-xs font-medium text-muted"
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 shrink-0 rounded-full bg-current ${color} ${pulse ? 'animate-dot-pulse' : ''}`}
          />
          <span className={status === 'expired' ? 'text-danger' : ''}>
            {label}
          </span>
        </p>
      </div>
    </header>
  )
}
