import { designTokens } from "@jlmr/shared/design-tokens/tokens";
import type { TextStyle } from "react-native";

type TextStep = keyof typeof designTokens.text;

/** The text scale as React Native styles. Spread one step into a style: `...jlmrText.small`. */
export const jlmrText = Object.fromEntries(
  Object.entries(designTokens.text).map(([step, { size, lineHeight, weight }]) => [
    step,
    { fontSize: size, lineHeight, fontWeight: String(weight) as TextStyle["fontWeight"] },
  ]),
) as Record<TextStep, Pick<TextStyle, "fontSize" | "lineHeight" | "fontWeight">>;
