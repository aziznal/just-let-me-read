import { designTokens } from "@jlmr/shared/design-tokens/tokens";
import type { ReactElement } from "react";

export type JlmrIconSize = keyof typeof designTokens.iconSize;

/** An icon takes a size step and nothing else. */
export type JlmrIcon = (props: { size?: JlmrIconSize }) => ReactElement;

export const iconSizePx = designTokens.iconSize;

// The app chrome has no dark mode yet (card 07), so icons draw in the light foreground.
export const iconColor = designTokens.color.foreground.light;
