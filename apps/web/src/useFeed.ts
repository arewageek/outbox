import { useEffect, useState } from 'react'

export type SharedImage = {
  id: string
  name: string
  group: string // the same for images sent together
}

export type Item = {
  id: number
  text: string
  image?: SharedImage
  sentAt: string
  mine: boolean // sent from this device
}

export type Status = 'connecting' | 'connected' | 'reconnecting' | 'expired'

/** Follows the host's feed, reconnecting whenever the connection drops. */
export function useFeed() {
  const [items, setItems] = useState<Item[]>([])
  const [status, setStatus] = useState<Status>('connecting')

  useEffect(() => {
    const events = new EventSource('/api/events')

    events.onopen = () => setStatus('connected')

    events.onmessage = (event) => {
      const item: Item = JSON.parse(event.data)
      // The host replays the feed after a reconnect, so skip what we have.
      setItems((current) =>
        current.some(({ id }) => id === item.id) ? current : [...current, item],
      )
    }

    events.onerror = () => {
      // The browser gives up only when the host refuses us, which means our
      // key belongs to an earlier session. Otherwise it keeps retrying.
      const refused = events.readyState === EventSource.CLOSED
      setStatus(refused ? 'expired' : 'reconnecting')
    }

    return () => events.close()
  }, [])

  return { items, status }
}
