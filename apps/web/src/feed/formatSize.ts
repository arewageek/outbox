const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte']

/** Writes a size in bytes the way people read it, such as "2.4 MB". */
export function formatSize(bytes: number): string {
  let size = bytes
  let unit = 0
  while (size >= 1000 && unit < units.length - 1) {
    size /= 1000
    unit += 1
  }
  return new Intl.NumberFormat(undefined, {
    style: 'unit',
    unit: units[unit],
    unitDisplay: unit === 0 ? 'long' : 'short',
    maximumFractionDigits: 1,
  }).format(size)
}
