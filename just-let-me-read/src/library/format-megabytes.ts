/** A file size for people: "under 1 MB" or a whole number of megabytes. */
export function formatMegabytes(bytes: number) {
  const mb = bytes / (1024 * 1024);
  return mb < 1 ? "under 1 MB" : `${Math.round(mb)} MB`;
}
