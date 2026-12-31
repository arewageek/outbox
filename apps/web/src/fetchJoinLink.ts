export type JoinLink = {
  link: string
  qr: string // a PNG image in base64
}

/** Gets the link that lets another device join this session. */
export async function fetchJoinLink(): Promise<JoinLink> {
  const response = await fetch('/api/join-link')
  if (!response.ok) {
    throw new Error(await response.text())
  }
  return response.json()
}
