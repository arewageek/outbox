import type { Upload } from './useFileSender'

export function UploadProgress({ upload }: { upload: Upload }) {
  const { name, progress, waiting, cancel } = upload

  return (
    <div className="flex items-center gap-3 rounded-xl bg-surface px-3 py-1.5 text-xs ring-1 ring-inset ring-hairline">
      <div className="min-w-0 flex-1">
        <div className="flex gap-2 font-medium">
          <span className="truncate text-ink">{name}</span>
          <span className="ml-auto shrink-0 text-muted tabular-nums">
            {Math.floor(progress * 100)}%{waiting > 0 && ` · ${waiting} more`}
          </span>
        </div>
        <progress
          value={progress}
          aria-label={`Sending ${name}`}
          className="upload-bar mt-1 block h-1.5 w-full rounded-full"
        />
      </div>
      <button
        type="button"
        onClick={cancel}
        aria-label={`Cancel sending ${name}`}
        className="min-h-8 shrink-0 cursor-pointer font-medium text-accent pointer-coarse:min-h-11"
      >
        Cancel
      </button>
    </div>
  )
}
