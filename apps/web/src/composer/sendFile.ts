type SendFileOptions = {
  group: string
  signal: AbortSignal
  onProgress: (fraction: number) => void
}

/** Uploads one file. Uses XMLHttpRequest because fetch cannot report progress. */
export function sendFile(
  file: File,
  { group, signal, onProgress }: SendFileOptions,
): Promise<void> {
  const query = new URLSearchParams({ name: file.name, group })

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.upload.onprogress = ({ loaded, total }) => {
      if (total > 0) onProgress(loaded / total)
    }
    request.onload = () => {
      if (request.status === 201) resolve()
      else reject(new Error(request.responseText))
    }
    request.onerror = () =>
      reject(new Error('Check your connection and try again.'))
    request.onabort = () => reject(signal.reason)
    signal.addEventListener('abort', () => request.abort())

    request.open('POST', `/api/files?${query}`)
    request.send(file)
  })
}
