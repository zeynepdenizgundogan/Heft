const MB = 1_000_000;

/** "0.4 MB", "12 MB" or "1.2 GB". */
export function formatSize(bytes: number): string {
  if (bytes >= 1000 * MB) return `${(bytes / (1000 * MB)).toFixed(1)} GB`;
  const size = bytes / MB;
  return `${size > 0 && size < 10 ? size.toFixed(1) : Math.round(size)} MB`;
}
