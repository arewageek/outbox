import { useState } from 'react'
import { copyText } from './copyText'
import type { Item } from './useFeed'

export function FeedItem({ item }: { item: Item }) {
  const [hint, setHint] = useState('Tap to copy')

  async function copy() {
    const copied = await copyText(item.text)
    setHint(copied ? 'Copied' : 'Could not copy. Select the text instead.')
  }

  return (
    <li>
      <button type="button" className="item" onClick={copy}>
        <span className="text">{item.text}</span>
        <span className="hint">{hint}</span>
      </button>
    </li>
  )
}
