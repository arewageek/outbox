export type TextPart =
  | { kind: 'text'; start: number; value: string }
  | { kind: 'link'; start: number; value: string; href: string }

const urlPattern = /https?:\/\/[^\s<>]+/g
const trailingPunctuation = /[.,;:!?'"]+$/
const closingPairs: Record<string, string> = {
  ')': '(',
  ']': '[',
  '}': '{',
}

/** Splits plain text into literal text segments and safe http(s) links. */
export function parseText(text: string): TextPart[] {
  const parts: TextPart[] = []
  let lastIndex = 0

  for (const match of text.matchAll(urlPattern)) {
    const start = match.index
    const raw = match[0]
    const clean = trimTrailing(raw)
    const href = validHttpUrl(clean)

    if (!href) continue

    if (start > lastIndex) {
      parts.push({
        kind: 'text',
        start: lastIndex,
        value: text.slice(lastIndex, start),
      })
    }
    parts.push({ kind: 'link', start, value: clean, href })
    lastIndex = start + clean.length
  }

  if (lastIndex < text.length) {
    parts.push({
      kind: 'text',
      start: lastIndex,
      value: text.slice(lastIndex),
    })
  }

  return parts.length > 0 ? parts : [{ kind: 'text', start: 0, value: text }]
}

/** Returns true when the entire trimmed message is a single valid http(s) URL. */
export function isSingleUrl(text: string): boolean {
  const trimmed = text.trim()
  if (trimmed === '' || /\s/.test(trimmed)) return false
  return validHttpUrl(trimmed) !== null
}

function trimTrailing(raw: string): string {
  let result = raw
  while (result.length > 0) {
    const withoutPunct = result.replace(trailingPunctuation, '')
    if (withoutPunct !== result) {
      result = withoutPunct
      continue
    }

    const last = result[result.length - 1]
    const open = closingPairs[last]
    if (open && countChar(result, last) > countChar(result, open)) {
      result = result.slice(0, -1)
      continue
    }
    break
  }
  return result
}

function countChar(text: string, target: string): number {
  let count = 0
  for (const char of text) {
    if (char === target) count += 1
  }
  return count
}

function validHttpUrl(candidate: string): string | null {
  try {
    const parsed = new URL(candidate)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }
    return parsed.href
  } catch {
    return null
  }
}
