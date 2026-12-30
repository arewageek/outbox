import { useEffect, useState } from 'react'
import type { SharedFile } from './sharedFile'

export type Item = {
  id: number
  text: string
  file?: SharedFile
  sentAt: string
  mine: boolean // sent from this device
}

export type Status = 'connecting' | 'connected' | 'reconnecting' | 'expired'

type Session = {
  id: string
  remembered: boolean // this device can join later sessions without scanning
}

/** Follows the host's feed, reconnecting whenever the connection drops. */
export function useFeed() {
  const [items, setItems] = useState<Item[]>([])
  const [session, setSession] = useState('')
  const [remembered, setRemembered] = useState(false)
  const [status, setStatus] = useState<Status>('connecting')

  useEffect(() => {
    const events = new EventSource('/api/events')
    let currentSession = ''
    let hostStopped = false

    events.onopen = () => {
      hostStopped = false
      setStatus('connected')
    }

    // Item numbers start again in each session, so items cannot be mixed.
    events.addEventListener('session', (event) => {
      const { id, remembered }: Session = JSON.parse(event.data)
      setRemembered(remembered)
      if (id === currentSession) return
      currentSession = id
      setSession(id)
      setItems([])
    })

    events.addEventListener('item', (event) => {
      const item: Item = JSON.parse(event.data)
      // The host replays the feed after a reconnect, so skip what we have.
      setItems((current) =>
        current.some(({ id }) => id === item.id) ? current : [...current, item],
      )
    })

    events.addEventListener('ended', () => {
      hostStopped = true
      setStatus('expired')
    })

    events.onerror = () => {
      // The browser gives up only when the host refuses us, which means our
      // key belongs to an earlier session. Otherwise it keeps retrying, which
      // lets a remembered device back in when the host starts again.
      const refused = events.readyState === EventSource.CLOSED
      if (refused) setRemembered(false)
      setStatus(refused || hostStopped ? 'expired' : 'reconnecting')
    }

    return () => events.close()
  }, [])

  return {
    items,
    session,
    status,
    remembered,
    onRemembered: () => setRemembered(true),
  }
}
