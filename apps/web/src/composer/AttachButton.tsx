import { type ChangeEvent, useRef } from 'react'
import { AttachIcon } from '../Icons'

type AttachButtonProps = {
  disabled: boolean
  onFiles: (files: File[]) => void
}

export function AttachButton({ disabled, onFiles }: AttachButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onFiles([...(event.target.files ?? [])])
    event.target.value = '' // so the same file can be chosen again
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        onChange={handleChange}
      />
      <button
        type="button"
        disabled={disabled}
        aria-label="Send files"
        onClick={() => inputRef.current?.click()}
        className="flex h-[34px] w-[34px] pointer-coarse:h-11 pointer-coarse:w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted hover:not-disabled:bg-surface-subtle hover:not-disabled:text-ink disabled:cursor-not-allowed disabled:opacity-25"
      >
        <AttachIcon />
      </button>
    </>
  )
}
