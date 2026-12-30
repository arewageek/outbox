import { fileUrl, type SharedFile } from './sharedFile'

export function SaveLink({ file }: { file: SharedFile }) {
  return (
    <a
      href={fileUrl(file)}
      download={file.name}
      aria-label={`Save ${file.name}`}
      className="inline-flex min-h-6 items-center font-medium text-accent pointer-coarse:min-h-11"
    >
      Save
    </a>
  )
}
