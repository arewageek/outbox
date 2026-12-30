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
