import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import type { ReactNode } from "react";

import { constants_buttonGroup, constants_toolbar } from "./constants.ts";

const TONES = {
  /** On the app's own background, such as in a dialog. */
  surface: constants_buttonGroup,
  /** On the ink toolbar. */
  ink: constants_toolbar,
};

/** Picks one of a few options, drawn as a connected button group, on Base UI ToggleGroup. */
export function JlmrSegments<T extends string>({
  options,
  value,
  onChange,
  label,
  tone = "surface",
}: {
  options: { value: T; label: ReactNode; ariaLabel?: string }[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
  tone?: keyof typeof TONES;
}) {
  const classes = TONES[tone];
  return (
    <ToggleGroup
      value={[value]}
      // A click on the chosen option sends an empty list. Ignoring it keeps one option chosen.
      onValueChange={(next: T[]) => next[0] !== undefined && onChange(next[0])}
      aria-label={label}
      className={`max-w-full ${classes.GROUP}`}
    >
      {options.map((option) => (
        <Toggle key={option.value} value={option.value} aria-label={option.ariaLabel} className={`${classes.BUTTON} ${classes.PRESSED}`}>
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
