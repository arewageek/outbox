import { useEffect, useState } from 'react'
import { useCopy } from './feed/useCopy'
import { fetchJoinLink, type JoinLink } from './fetchJoinLink'
import { CheckIcon, CopyIcon } from './Icons'

const copyLabels = {
  idle: 'Copy link',
  copied: 'Copied',
  failed: 'Could not copy',
}

function displayOrigin(link: string): string {
  try {
    return new URL(link).origin
  } catch {
    return ''
  }
}

type AddDeviceProps = {
  showAddress?: boolean
}

/** The QR code that another device scans to join, and the same link to copy. */
export function AddDevice({ showAddress = false }: AddDeviceProps) {
  const [joinLink, setJoinLink] = useState<JoinLink | null>(null)
  const [failed, setFailed] = useState(false)
  const { copyState, copy } = useCopy(joinLink?.link ?? '')
  const origin = joinLink ? displayOrigin(joinLink.link) : ''
  const isCopied = copyState === 'copied'

  useEffect(() => {
    fetchJoinLink()
      .then(setJoinLink)
      .catch(() => setFailed(true))
  }, [])

  return (
    <div className="flex shrink-0 flex-col items-center gap-3 text-center">
      {/* Off-white paper in dark mode too, because scanners need the light border. */}
      <div className="flex h-48 w-48 items-center justify-center rounded-[18px] bg-[#f6f6f4] p-3.5 ring-1 ring-inset ring-black/6 dark:ring-white/15">
        {joinLink && (
          <img
            src={`data:image/png;base64,${joinLink.qr}`}
            alt="QR code to join"
            className="h-full w-full [image-rendering:pixelated]"
          />
        )}
        {failed && (
          <p className="m-0 px-2 text-xs text-red-700" role="alert">
            Could not load the QR code. Reload the page to try again.
          </p>
        )}
      </div>

      <div className="flex flex-col items-center gap-2">
        {showAddress && origin && (
          <span className="hidden font-mono text-[11px] tracking-[-0.01em] text-subtle sm:block">
            {origin}
          </span>
        )}
        <button
          type="button"
          onClick={copy}
          disabled={!joinLink}
          className={[
            'inline-flex h-9 pointer-coarse:min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-medium ring-1 ring-inset transition-[background-color,color,transform] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50',
            isCopied
              ? 'bg-ok-soft text-ok ring-ok-ring'
              : 'bg-surface-subtle text-ink ring-hairline-strong hover:bg-hairline',
          ].join(' ')}
        >
          {isCopied ? <CheckIcon /> : <CopyIcon />}
          <span>{copyLabels[copyState]}</span>
        </button>
      </div>
    </div>
  )
}
