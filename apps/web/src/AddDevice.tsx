import { useEffect, useState } from 'react'
import { useCopy } from './feed/useCopy'
import { fetchJoinLink, type JoinLink } from './fetchJoinLink'

const copyLabels = {
  idle: 'Copy link',
  copied: 'Copied',
  failed: 'Could not copy',
}

/** Shows the QR code that another device scans to join. */
export function AddDevice() {
  const [joinLink, setJoinLink] = useState<JoinLink | null>(null)
  const [failed, setFailed] = useState(false)
  const { copyState, copy } = useCopy(joinLink?.link ?? '')

  useEffect(() => {
    fetchJoinLink()
      .then(setJoinLink)
      .catch(() => setFailed(true))
  }, [])

  return (
    <section className="flex flex-col items-center text-center">
      <h2 className="m-0 text-sm font-semibold">Add a device</h2>
      <p className="mt-0.5 mb-2 text-muted">
        Scan with a device on the same Wi-Fi.
      </p>
      <div className="flex h-52 w-52 items-center justify-center">
        {joinLink && (
          <img
            src={`data:image/png;base64,${joinLink.qr}`}
            alt="QR code to join"
            className="h-full w-full rounded-lg [image-rendering:pixelated]"
          />
        )}
        {failed && (
          <p className="m-0 text-danger" role="alert">
            Could not load the QR code. Close this and try again.
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={copy}
        disabled={!joinLink}
        className="min-h-8 cursor-pointer font-medium text-accent disabled:opacity-60 pointer-coarse:min-h-11"
      >
        {copyLabels[copyState]}
      </button>
    </section>
  )
}
