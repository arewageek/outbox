import { Composer } from './Composer'
import { FeedItem } from './FeedItem'
import { type Status, useFeed } from './useFeed'

const statusLabels: Record<Status, string> = {
  connecting: 'Connecting…',
  connected: 'Connected',
  reconnecting: 'Disconnected. Retrying…',
  expired: 'Not joined. Scan the QR code on the host.',
}

export function App() {
  const { items, status } = useFeed()

  return (
    <main>
      <header>
        <h1>Outbox</h1>
        <p role="status">{statusLabels[status]}</p>
      </header>

      <ul className="feed">
        {items.map((item) => (
          <FeedItem key={item.id} item={item} />
        ))}
      </ul>

      {status !== 'expired' && <Composer />}
    </main>
  )
}
