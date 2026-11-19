export const BookDownloaderStatuses = {
  Idle: "idle",
  Asking: "asking",
  Downloading: "downloading",
} as const;

export type BookDownloaderStatus = (typeof BookDownloaderStatuses)[keyof typeof BookDownloaderStatuses];

export function getBookDownloaderStatuses(): readonly [BookDownloaderStatus] {
  return Object.values(BookDownloaderStatuses) as [BookDownloaderStatus];
}

export function isBookDownloaderStatus(value: string): value is BookDownloaderStatus {
  return getBookDownloaderStatuses().includes(value as BookDownloaderStatus);
}
