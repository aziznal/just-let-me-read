export const SyncNowOutcomes = {
  Synced: "synced",
  Waiting: "waiting",
  Failed: "failed",
} as const;

export type SyncNowOutcome = (typeof SyncNowOutcomes)[keyof typeof SyncNowOutcomes];

export function getSyncNowOutcomes(): readonly [SyncNowOutcome] {
  return Object.values(SyncNowOutcomes) as [SyncNowOutcome];
}

export function isSyncNowOutcome(value: string): value is SyncNowOutcome {
  return getSyncNowOutcomes().includes(value as SyncNowOutcome);
}
