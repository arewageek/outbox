/** Lets this device join later sessions without scanning. */
export function rememberDevice() {
  return sendRemember('POST')
}

/** Makes this device scan again once the current session ends. */
export function forgetDevice() {
  return sendRemember('DELETE')
}

async function sendRemember(method: 'POST' | 'DELETE') {
  const response = await fetch('/api/remember', { method })
  if (!response.ok) {
    throw new Error(await response.text())
  }
}

const declinedKey = 'outbox-remember-declined'

export function hasDeclined(session: string): boolean {
  return localStorage.getItem(declinedKey) === session
}

/** Stops the app from asking again during this session. */
export function decline(session: string) {
  localStorage.setItem(declinedKey, session)
}
