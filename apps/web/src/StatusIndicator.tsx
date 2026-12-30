import type { Status } from './feed/useFeed'

const statusStyles: Record<
  Status,
  { label: string; color: string; pulse?: boolean }
> = {
  connecting: { label: 'Connecting…', color: 'text-warn', pulse: true },
  connected: { label: 'Connected', color: 'text-ok' },
  reconnecting: { label: 'Reconnecting…', color: 'text-warn', pulse: true },
  expired: { label: 'Session ended', color: 'text-danger' },
}

export function StatusIndicator({ status }: { status: Status }) {
  const { label, color, pulse } = statusStyles[status]

  return (
    <span
      data-status={status}
      role="status"
      className="inline-flex items-center gap-1.5 text-xs font-medium text-muted"
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-full bg-current ${color} ${pulse ? 'animate-dot-pulse' : ''}`}
      />
      <span className={status === 'expired' ? 'text-danger' : ''}>{label}</span>
    </span>
  )
}
