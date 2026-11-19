export const MobileDataAnswers = {
  Download: "download",
  NotNow: "not-now",
} as const;

export type MobileDataAnswer = (typeof MobileDataAnswers)[keyof typeof MobileDataAnswers];

export function getMobileDataAnswers(): readonly [MobileDataAnswer] {
  return Object.values(MobileDataAnswers) as [MobileDataAnswer];
}

export function isMobileDataAnswer(value: string): value is MobileDataAnswer {
  return getMobileDataAnswers().includes(value as MobileDataAnswer);
}
