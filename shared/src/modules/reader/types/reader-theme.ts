import { exhaustiveGuard } from "../../../result";

/** How the reader colors the pages. System follows the device's light or dark setting. */
export const ReaderThemes = {
  Light: "light",
  Dark: "dark",
  System: "system",
} as const;

export type ReaderTheme = (typeof ReaderThemes)[keyof typeof ReaderThemes];

export function getReaderThemes(): readonly [ReaderTheme] {
  return Object.values(ReaderThemes) as [ReaderTheme];
}

export function isReaderTheme(value: string): value is ReaderTheme {
  return getReaderThemes().includes(value as ReaderTheme);
}

export function readerTheme_label(theme: ReaderTheme): string {
  switch (theme) {
    case ReaderThemes.Light:
      return "Light";
    case ReaderThemes.Dark:
      return "Dark";
    case ReaderThemes.System:
      return "System";
    default:
      return exhaustiveGuard(theme);
  }
}

/** Whether the pages show dark, given the device's own setting. */
export function readerTheme_isDark(theme: ReaderTheme, systemDark: boolean): boolean {
  return theme === ReaderThemes.Dark || (theme === ReaderThemes.System && systemDark);
}
