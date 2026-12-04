import { designTokens } from "@jlmr/shared/design-tokens/tokens";
import type { ReactElement } from "react";

export type JlmrIconSize = keyof typeof designTokens.iconSize;
export type JlmrIconColor = keyof typeof designTokens.color;

export type JlmrIcon = (props: { size?: JlmrIconSize; color?: JlmrIconColor }) => ReactElement;

export const iconSizePx = designTokens.iconSize;

// The app chrome has no dark mode yet (card 07), so icons draw in the light value of their token.
export function iconColor(color: JlmrIconColor = "foreground"): string {
  return designTokens.color[color].light;
}
