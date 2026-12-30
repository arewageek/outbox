import type { ReactNode } from 'react'

const tones = {
  danger: 'bg-danger-soft text-danger ring-danger-ring',
  warn: 'bg-warn-soft text-warn ring-warn-ring',
}

type NoticeProps = {
  tone: keyof typeof tones
  children: ReactNode
}

export function Notice({ tone, children }: NoticeProps) {
  return (
    <p
      className={`m-0 rounded-xl px-3 py-1.5 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}
      role={tone === 'danger' ? 'alert' : 'status'}
    >
      {children}
    </p>
  )
}
