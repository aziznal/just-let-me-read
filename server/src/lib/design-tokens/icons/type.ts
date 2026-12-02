import { designTokens } from "@jlmr/shared/design-tokens/tokens";
import type { ReactElement } from "react";

export type JlmrIconSize = keyof typeof designTokens.iconSize;

/** An icon takes a size step and nothing else. The glyph draws in the text color around it. */
export type JlmrIcon = (props: { size?: JlmrIconSize }) => ReactElement;

export const iconSizePx = designTokens.iconSize;
