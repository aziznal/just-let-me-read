import { designTokens } from "@jlmr/shared/design-tokens/tokens";

// The app chrome has no dark mode yet (card 07), so the library reads the light token values.
const color = designTokens.color;
export const libraryColors = {
  background: color.background.light,
  foreground: color.foreground.light,
  surface: color.surface.light,
  muted: color.muted.light,
  border: color.border.light,
  scrim: color.scrim.light,
  raised: color.raised.light,
  danger: color.danger.light,
  dangerFg: color.dangerFg.light,
  accent: color.accent.light,
  accentFg: color.accentFg.light,
  accentSoft: color.accentSoft.light,
  wood: color.wood.light,
  woodLight: color.woodLight.light,
  woodDark: color.woodDark.light,
  shelfBack: color.shelfBack.light,
  ribbon: color.ribbon.light,
};
