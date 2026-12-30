import type { Item } from './useFeed'

/**
 * Splits the feed into entries to show: images sent together share one, placed
 * where the first of them arrived. Everything else is alone.
 */
export function groupItems(items: Item[]): Item[][] {
  const entries: Item[][] = []
  const groups = new Map<string, Item[]>()

  for (const item of items) {
    const group = item.file?.kind === 'image' ? item.file.group : undefined
    const existing = group ? groups.get(group) : undefined
    if (existing) {
      existing.push(item)
      continue
    }
    const entry = [item]
    entries.push(entry)
    if (group) groups.set(group, entry)
  }
  return entries
}
