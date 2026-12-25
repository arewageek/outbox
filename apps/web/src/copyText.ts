/** Copies text to the clipboard and reports whether it worked. */
export async function copyText(text: string): Promise<boolean> {
  // Browsers offer the Clipboard API only over HTTPS or on localhost.
  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return false
    }
  }
  return copyWithSelection(text)
}

/** The older way to copy, which still works over plain HTTP. */
function copyWithSelection(text: string): boolean {
  const field = document.createElement('textarea')
  field.value = text
  field.readOnly = true // stops phones from opening the keyboard
  field.style.position = 'fixed'
  field.style.opacity = '0'
  document.body.append(field)
  field.select()
  field.setSelectionRange(0, text.length) // iOS ignores select() alone
  const copied = document.execCommand('copy')
  field.remove()
  return copied
}
