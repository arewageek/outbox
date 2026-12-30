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

/** Follows the host's feed, reconnecting whenever the connection drops. */
export function useFeed() {
  const [items, setItems] = useState<Item[]>([])
  const [session, setSession] = useState('')
  const [status, setStatus] = useState<Status>('connecting')

  useEffect(() => {
    const events = new EventSource('/api/events')
    let currentSession = ''

    events.onopen = () => setStatus('connected')

    // Item numbers start again in each session, so items cannot be mixed.
    events.addEventListener('session', ({ data }) => {
      if (data === currentSession) return
      currentSession = data
      setSession(data)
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
      events.close() // otherwise the browser keeps trying to reconnect
      setStatus('expired')
    })

    events.onerror = () => {
      // The browser gives up only when the host refuses us, which means our
      // key belongs to an earlier session. Otherwise it keeps retrying.
      const refused = events.readyState === EventSource.CLOSED
      setStatus(refused ? 'expired' : 'reconnecting')
    }

    return () => events.close()
  }, [])

  return { items, session, status }
}
