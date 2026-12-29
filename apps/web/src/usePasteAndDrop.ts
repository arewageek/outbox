import { useEffect, useEffectEvent } from 'react'

/** Catches files pasted or dropped anywhere on the page. */
export function usePasteAndDrop(onFiles: (files: File[]) => void) {
  const receive = useEffectEvent(onFiles)

  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      const files = [...(event.clipboardData?.files ?? [])]
      if (files.length === 0) return // pasted text goes to the text box as usual

      event.preventDefault()
      receive(files)
    }

    // Without this the browser does not allow a drop.
    function handleDragOver(event: DragEvent) {
      if (event.dataTransfer?.types.includes('Files')) event.preventDefault()
    }

    function handleDrop(event: DragEvent) {
      const files = [...(event.dataTransfer?.files ?? [])]
      if (files.length === 0) return

      event.preventDefault() // otherwise the browser opens the file
      receive(files)
    }

    window.addEventListener('paste', handlePaste)
    window.addEventListener('dragover', handleDragOver)
    window.addEventListener('drop', handleDrop)
    return () => {
      window.removeEventListener('paste', handlePaste)
      window.removeEventListener('dragover', handleDragOver)
      window.removeEventListener('drop', handleDrop)
    }
  }, [])
}
