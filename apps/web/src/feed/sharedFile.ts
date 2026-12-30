export type SharedFile = {
  id: string
  name: string
  kind: 'image' | 'video' | 'other'
  size: number // in bytes
  group: string // the same for files sent together
}

export function fileUrl(file: SharedFile): string {
  return `/api/files/${file.id}`
}
