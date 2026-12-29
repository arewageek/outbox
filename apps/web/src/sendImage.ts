export async function sendImage(file: File) {
  const name = encodeURIComponent(file.name)
  const response = await fetch(`/api/images?name=${name}`, {
    method: 'POST',
    body: file,
  })
  if (!response.ok) {
    throw new Error(await response.text())
  }
}
