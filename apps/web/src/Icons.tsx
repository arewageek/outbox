import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

function Icon({ children, ...props }: IconProps) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  )
}

export function OutboxMark(props: IconProps) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <path d="M13.7 2.15 A10 10 0 1 0 21.85 10.3 L19.19 12.96 A7.25 7.25 0 1 1 11.04 4.81 Z" />
      <path d="M15.8 2 L22 2 L22 8.2 L19.25 10.95 L19.25 6.69 L15.52 10.42 L13.58 8.48 L17.31 4.75 L13.05 4.75 Z" />
    </svg>
  )
}

export function CopyIcon(props: IconProps) {
  return (
    <Icon width="14" height="14" {...props}>
      <rect width="13" height="13" x="9" y="9" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </Icon>
  )
}

export function CheckIcon(props: IconProps) {
  return (
    <Icon width="13" height="13" strokeWidth="2.3" {...props}>
      <path d="M20 6 9 17l-5-5" />
    </Icon>
  )
}

export function SendIcon(props: IconProps) {
  return (
    <Icon width="15" height="15" strokeWidth="2.2" {...props}>
      <path d="m5 12 7-7 7 7" />
      <path d="M12 19V5" />
    </Icon>
  )
}

export function ArrowDownIcon(props: IconProps) {
  return (
    <Icon width="14" height="14" strokeWidth="2.1" {...props}>
      <path d="M12 5v14" />
      <path d="m19 12-7 7-7-7" />
    </Icon>
  )
}

export function AttachIcon(props: IconProps) {
  return (
    <Icon width="18" height="18" {...props}>
      <path d="m21 11.5-8.6 8.6a5.6 5.6 0 0 1-8-8L13 3.5a3.8 3.8 0 0 1 5.3 5.3l-8.6 8.6a1.9 1.9 0 0 1-2.7-2.7l7.9-7.9" />
    </Icon>
  )
}

export function FileIcon(props: IconProps) {
  return (
    <Icon width="22" height="22" {...props}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </Icon>
  )
}

export function DownloadIcon(props: IconProps) {
  return (
    <Icon width="15" height="15" strokeWidth="2.1" {...props}>
      <path d="M12 4v11" />
      <path d="m7 11 5 5 5-5" />
      <path d="M5 20h14" />
    </Icon>
  )
}

export function CloseIcon(props: IconProps) {
  return (
    <Icon width="18" height="18" {...props}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </Icon>
  )
}

export function ChevronIcon(props: IconProps) {
  return (
    <Icon width="20" height="20" {...props}>
      <path d="m15 18-6-6 6-6" />
    </Icon>
  )
}
