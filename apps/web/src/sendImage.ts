export async function sendImage(file: File, group: string) {
  const query = new URLSearchParams({ name: file.name, group })
  const response = await fetch(`/api/images?${query}`, {
    method: 'POST',
    body: file,
  })
  if (!response.ok) {
    throw new Error(await response.text())
  }
}
