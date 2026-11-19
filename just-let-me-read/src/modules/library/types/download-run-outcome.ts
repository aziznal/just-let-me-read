/** Waiting means the run stopped for the mobile-data question, or after "Not now". */
export const DownloadRunOutcomes = {
  Done: "done",
  Waiting: "waiting",
  Failed: "failed",
} as const;

export type DownloadRunOutcome = (typeof DownloadRunOutcomes)[keyof typeof DownloadRunOutcomes];

export function getDownloadRunOutcomes(): readonly [DownloadRunOutcome] {
  return Object.values(DownloadRunOutcomes) as [DownloadRunOutcome];
}

export function isDownloadRunOutcome(value: string): value is DownloadRunOutcome {
  return getDownloadRunOutcomes().includes(value as DownloadRunOutcome);
}
