/** Lets this device join later sessions without scanning. */
export async function rememberDevice() {
  const response = await fetch('/api/remember', { method: 'POST' })
  if (!response.ok) {
    throw new Error(await response.text())
  }
}
